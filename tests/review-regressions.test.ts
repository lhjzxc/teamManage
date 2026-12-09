import test from 'node:test';
import assert from 'node:assert/strict';
import {applyAction,cleanDemo,canInitializeWorkspace} from '../lib/domain.ts';
import {createSeed} from '../lib/seed.ts';
import {buildSaveAction,mergeRecord} from '../lib/editing.ts';
import {encodeSnapshot,decodeSnapshot} from '../lib/persistence.ts';
const identity={userId:'owner',email:'owner@example.test',name:'真实管理员'};
test('公开站点仅允许已配置的拥有者初始化管理员，缺失配置时拒绝初始化',()=>{
  assert.equal(canInitializeWorkspace(identity,' OWNER@EXAMPLE.TEST '),true);
  assert.equal(canInitializeWorkspace({...identity,email:'stranger@example.test'},'owner@example.test'),false);
  assert.equal(canInitializeWorkspace(identity,''),false);
});
test('分块落在 emoji 中间时，逐块 UTF-8 存储不会损坏原文',()=>{
  const state=createSeed(identity);state.docs[0].content='';
  const marker='"content":"';const position=JSON.stringify(state).indexOf(marker)+marker.length;
  state.docs[0].content='x'.repeat(128000-position-1)+'😀完整';
  const {parts}=encodeSnapshot(state);const persisted=parts.map(part=>Buffer.from(part,'utf8').toString('utf8'));
  assert.equal(decodeSnapshot(persisted).docs[0].content.endsWith('😀完整'),true);
});
test('成员改名后清理示例仍保留其真实评论及目标，兼容旧评论格式',()=>{
  const seed=createSeed(identity);const withComment=applyAction(seed,{type:'comment.add',id:'r1',text:'真实交接结论'},identity);
  const renamed=applyAction(withComment,{type:'member.save',member:{...withComment.members[0],name:'新的显示姓名'}},identity);
  // Simulate a record saved before comment.add began retaining the target.
  renamed.items.find(i=>i.id==='r1')!.isDemo=true;
  assert.equal(cleanDemo(renamed).items.find(i=>i.id==='r1')?.comments[0].text,'真实交接结论');
});
test('清理示例保留真实任务和真实版本的有效需求、工作项及用例引用',()=>{
  const seed=createSeed(identity);const task={...seed.items.find(i=>i.kind==='task')!,id:'real-task',requirementId:'r1',isDemo:false};seed.items.push(task);
  seed.releases.push({...seed.releases[0],id:'real-release',isDemo:false,itemIds:['r2'],testIds:['case3']});
  const next=cleanDemo(seed);
  assert.equal(next.items.find(i=>i.id==='real-task')?.requirementId,'r1');assert.ok(next.items.find(i=>i.id==='r1'));
  assert.deepEqual(next.releases.find(r=>r.id==='real-release')?.itemIds,['r2']);assert.deepEqual(next.releases.find(r=>r.id==='real-release')?.testIds,['case3']);assert.ok(next.tests.find(t=>t.id==='case3'));
});
test('所有示例工作项均可原样保存，Bug 的关联需求属于同一项目',()=>{
  const state=createSeed(identity);for(const item of state.items)assert.doesNotThrow(()=>applyAction(state,{type:'item.save',item},identity),item.code);
});
test('并发修改不同字段可以合并，相同字段冲突不能静默覆盖',()=>{
  const base={title:'原标题',assigneeId:'m1'};
  assert.deepEqual(mergeRecord(base,{title:'同事的新标题',assigneeId:'m1'},{title:'原标题',assigneeId:'m2'}),{title:'同事的新标题',assigneeId:'m2'});
  assert.throws(()=>mergeRecord(base,{title:'同事的新标题',assigneeId:'m1'},{title:'我的新标题',assigneeId:'m1'}),/同一字段/);
});
test('文档请求只包含可编辑字段，不回传正文历史或其他成员评论',()=>{
  const doc={...createSeed(identity).docs[0],content:'文'.repeat(100000),history:[{content:'文'.repeat(100000),at:'',author:'',version:1}]};
  const action=buildSaveAction('doc',doc,doc);
  assert.equal('history' in action.doc!,false);assert.equal('content' in action.base!,false);assert.ok(JSON.stringify(action).length<210000);
});
test('超过 D1 单行长度的工作区以多行分块保持内容完整',()=>{
  const state=createSeed(identity);state.docs=Array.from({length:7},(_,i)=>({...state.docs[0],id:`long${i}`,content:'长'.repeat(100000)}));
  const snapshot=encodeSnapshot(state);
  assert.ok(snapshot.parts.length>1);for(const part of snapshot.parts)assert.ok(new TextEncoder().encode(part).length<1000000);
  assert.deepEqual(decodeSnapshot(snapshot.parts),JSON.parse(JSON.stringify(state)));
});
test('清理示例保留真实活动、真实文档的项目，以及真实附件和评论的目标',()=>{
  const state=createSeed(identity);state.activities.unshift({id:'real',actor:identity.name,text:'真实活动',at:new Date().toISOString()});
  state.docs.push({...state.docs[0],id:'realDoc',title:'真实文档',projectId:'p2',author:identity.name,isDemo:false});
  state.attachments.push({id:'file',targetId:state.docs[0].id,name:'真实附件',size:12,uploadedAt:'',author:identity.name});
  state.items[0].comments.push({id:'comment',author:identity.name,text:'真实交接内容',at:''});
  const next=cleanDemo(state);
  assert.ok(next.projects.find(p=>p.id==='p2'));assert.ok(next.docs.find(d=>d.id===state.docs[0].id));assert.ok(next.items.find(i=>i.id===state.items[0].id));assert.deepEqual(next.activities.map(a=>a.id),['real']);
});
