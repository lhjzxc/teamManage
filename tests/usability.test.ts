import test from 'node:test';
import assert from 'node:assert/strict';
import {chatGPTSignInPath,chatGPTSignOutPath,loginPagePath,safeRelativeReturnPath} from '../lib/auth-paths.ts';
import {buildSaveAction,hasUnsavedChanges,planEditorSave} from '../lib/editing.ts';
import {readApiResponse,ApiResponseError} from '../lib/client-response.ts';
import {createSeed} from '../lib/seed.ts';
import {compatibleWorkView,boardStatuses,trackedRequirements,sortWorkItems} from '../lib/workflow-views.ts';
import {createEditorDraft,readEditorDraft} from '../lib/editor-draft.ts';

test('按截止日期从早到晚排序，未设置日期的工作项始终排在最后',()=>{
  const item=createSeed({userId:'owner',email:'owner@example.test',name:'管理员'}).items[0];
  const items=[
    {...item,id:'undated-first',dueDate:''},
    {...item,id:'later',dueDate:'2027-01-18'},
    {...item,id:'earliest',dueDate:'2027-01-02'},
    {...item,id:'latest-valid-date',dueDate:'9999-12-31'},
    {...item,id:'undated-last',dueDate:''},
  ];
  assert.deepEqual(sortWorkItems(items,'dueDate').map(i=>i.id),['earliest','later','latest-valid-date','undated-first','undated-last']);
});

test('默认排序保留输入顺序，日期排序不会改写共享工作项数组',()=>{
  const item=createSeed({userId:'owner',email:'owner@example.test',name:'管理员'}).items[0];
  const items=Object.freeze([{...item,id:'later',dueDate:'2027-02-01'},{...item,id:'sooner',dueDate:'2027-01-01'}]);
  assert.deepEqual(sortWorkItems(items,'default').map(i=>i.id),['later','sooner']);
  assert.deepEqual(sortWorkItems(items,'dueDate').map(i=>i.id),['sooner','later']);
  assert.deepEqual(items.map(i=>i.id),['later','sooner']);
});

test('相同截止日期保持原有顺序，空列表仍可排序',()=>{
  const item=createSeed({userId:'owner',email:'owner@example.test',name:'管理员'}).items[0];
  const items=[{...item,id:'first',dueDate:'2027-01-01'},{...item,id:'second',dueDate:'2027-01-01'}];
  assert.deepEqual(sortWorkItems(items,'dueDate').map(i=>i.id),['first','second']);
  assert.deepEqual(sortWorkItems([],'dueDate'),[]);
});

test('退出返回公开登录页，不返回受保护首页；登录只在明确点击时开始',()=>{
  const url=new URL(chatGPTSignOutPath(),'https://app.test');
  assert.equal(url.pathname,'/signout-with-chatgpt');
  assert.equal(url.searchParams.get('return_to'),'/login?logged_out=1');
  assert.equal(loginPagePath('/'),'/login');
  assert.equal(new URL(chatGPTSignInPath('/'),'https://app.test').searchParams.get('return_to'),'/');
});
test('登录返回地址拒绝外部站点、协议相对地址和认证回调循环',()=>{
  for(const path of ['https://evil.test','//evil.test','/\\evil.test','/callback','/signin-with-chatgpt','/signout-with-chatgpt'])assert.equal(safeRelativeReturnPath(path),'/');
  assert.equal(safeRelativeReturnPath('/?project=p1'), '/?project=p1');
});
test('草稿只比较可编辑字段，评论或文档历史刷新不会造成误报',()=>{
  const doc=createSeed({userId:'owner',email:'owner@example.test',name:'管理员'}).docs[0];
  assert.equal(hasUnsavedChanges('doc',doc,{...doc,history:[...doc.history,{version:0,content:'历史',author:'同事',at:''}]}),false);
  assert.equal(hasUnsavedChanges('doc',doc,{...doc,content:'未保存的新正文'}),true);
});
test('存在未发表的评论时不提交并关闭工作项',()=>{
  const item=createSeed({userId:'owner',email:'owner@example.test',name:'管理员'}).items[0];
  const decision=planEditorSave('item',item,item,'尚未发送的评论');
  assert.equal(decision.action,undefined);assert.match(decision.error!,/评论/);
  assert.ok(planEditorSave('item',item,item,'').action);
});
test('重新登录草稿保留字段和评论、排除历史，且仅原账号可在有效期内恢复',()=>{
  const doc=createSeed({userId:'owner',email:'owner@example.test',name:'管理员'}).docs[0];
  const saved=createEditorDraft('doc',doc,{...doc,content:'未保存的文档'},'评论草稿','owner',1000);
  const raw=JSON.stringify(saved);assert.equal(raw.includes('history'),false);
  assert.equal(readEditorDraft(raw,'owner',2000)?.draft.content,'未保存的文档');
  assert.equal(readEditorDraft(raw,'owner',2000)?.comment,'评论草稿');
  assert.equal(readEditorDraft(raw,'other',2000),null);assert.equal(readEditorDraft(raw,'owner',90000000),null);assert.equal(readEditorDraft('not json','owner',2000),null);
});
test('授权失效和非 JSON 错误返回清晰提示，而不是 JSON 解析异常',async()=>{
  await assert.rejects(()=>readApiResponse(new Response('<html>Sign in</html>',{status:401,headers:{'Content-Type':'text/html'}})),(error:unknown)=>error instanceof ApiResponseError&&error.status===401&&error.message.includes('登录'));
  await assert.rejects(()=>readApiResponse(new Response('Bad Gateway',{status:502})),/502/);
  await assert.rejects(()=>readApiResponse(new Response('<html>oops</html>',{status:200})),/无法识别/);
  assert.deepEqual(await readApiResponse(new Response(JSON.stringify({ok:true}),{headers:{'Content-Type':'application/json'}})),{ok:true});
});
test('切换到 Bug 页面不会保留需求流程表，看板保留待复测和取消工作',()=>{
  assert.equal(compatibleWorkView('bugs','tracking'),'list');assert.equal(compatibleWorkView('tasks','tracking'),'tracking');
  const state=createSeed({userId:'owner',email:'owner@example.test',name:'管理员'});state.items[0].status='cancelled';
  const columns=boardStatuses(state.items);assert.ok(columns.includes('resolved'));assert.ok(columns.includes('cancelled'));
});
test('按开发人员筛选任务后，流程表仍可找到关联需求',()=>{
  const state=createSeed({userId:'owner',email:'owner@example.test',name:'管理员'});
  const requirements=trackedRequirements(state,state.items.filter(i=>i.discipline==='前端'));
  assert.ok(requirements.some(i=>i.id==='r1'));assert.equal(requirements.every(i=>i.kind==='requirement'),true);
});
