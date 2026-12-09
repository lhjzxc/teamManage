import test from 'node:test';
import assert from 'node:assert/strict';
import { summarize, testSummary, canRelease, applyAction, authorize, cleanDemo, traceStage } from '../lib/domain.ts';
import { createSeed } from '../lib/seed.ts';

const identity = { userId: 'owner', email: 'owner@example.test', name: '工作区管理员' };
test('流程跟踪仅汇总对应需求的任务，受阻优先，未安排不伪装完成',()=>{
  const state=createSeed(identity);assert.equal(traceStage(state,'r1','前端').status,'done');assert.equal(traceStage(state,'r4','后端').status,'blocked');assert.equal(traceStage(state,'r1','联调').status,null);
});
test('可以创建不关联需求的新任务，空 ID 不属于自关联', () => {
  const state=createSeed(identity);
  const next=applyAction(state,{type:'item.save',item:{...state.items[0],id:'',kind:'task',title:'新建任务',requirementId:''}},identity);
  assert.ok(next.items.find(i=>i.title==='新建任务')?.id);
});
test('完成率不把取消、归档和已解决待复测 Bug 算成完成', () => {
  const state = createSeed(identity);
  state.items = [
    { ...state.items[0], id: 'a', kind: 'task', status: 'done', archived: false },
    { ...state.items[0], id: 'b', kind: 'task', status: 'cancelled', archived: false },
    { ...state.items[0], id: 'c', kind: 'task', status: 'todo', archived: true },
    { ...state.items[0], id: 'd', kind: 'bug', status: 'resolved', archived: false },
  ];
  assert.equal(summarize(state.items).total, 2);
  assert.equal(summarize(state.items).done, 1);
  assert.equal(summarize(state.items).percent, 50);
});
test('测试通过率的分母仅包含已执行用例', () => {
  assert.deepEqual(testSummary([{ result: 'pass' }, { result: 'fail' }, { result: 'pending' }] as any), { total: 3, executed: 2, passed: 1, pending: 1, percent: 50 });
});
test('成员权限必须匹配登录身份，读者不能写', () => {
  const state = createSeed(identity);
  assert.equal(authorize(state, identity, true).role, 'admin');
  assert.throws(() => authorize(state, { userId:'x',email:'stranger@example.test',name:'x' }, false), /尚未加入/);
  state.members.push({ id:'reader',name:'读者',email:'reader@example.test',role:'viewer',discipline:'访客',color:'#555' });
  assert.throws(() => authorize(state, {userId:'r',email:'reader@example.test',name:'r'}, true), /只读/);
});
test('禁止空标题、未知负责人、不安全链接和非法状态', () => {
  const state = createSeed(identity);
  for (const patch of [{title:' '},{assigneeId:'missing'},{url:'javascript:alert(1)'},{status:'banana'}]) {
    assert.throws(() => applyAction(state, {type:'item.save',item:{...state.items[0],...patch} as any}, identity));
  }
});
test('普通成员不能提升自己为管理员', () => {
  const state = createSeed(identity); const me = state.members.find(m => m.role==='member')!;
  assert.throws(() => applyAction(state,{type:'member.save',member:{...me,role:'admin'}},{userId:'m',email:me.email,name:me.name}), /管理员/);
});
test('严重 Bug、未完成任务、未通过用例阻止发布，空版本也不可发布', () => {
  const state = createSeed(identity); const release = state.releases[0];
  assert.equal(canRelease(state, release).ready, false);
  assert.equal(canRelease(state, {...release,itemIds:[],testIds:[]}).ready,false);
  release.itemIds.forEach(id => {const i = state.items.find(i=>i.id===id); if(i) i.status='done';});
  release.testIds.forEach(id => {const t=state.tests.find(t=>t.id===id);if(t)t.result='pass';});
  state.items.filter(i=>i.kind==='bug'&&i.projectId===release.projectId).forEach(i=>i.status='done');
  assert.equal(canRelease(state,release).ready,true);
});
test('Bug 修复后可以复测不通过并重新打开，活动日志记录真实操作者', () => {
  const state = createSeed(identity); const bug = state.items.find(i=>i.kind==='bug')!;
  const next = applyAction(state,{type:'item.save',item:{...bug,status:'resolved'}},identity);
  const reopened = applyAction(next,{type:'item.save',item:{...bug,status:'todo'}},identity);
  assert.equal(reopened.items.find(i=>i.id===bug.id)?.status,'todo');
  assert.equal(reopened.activities[0].actor,identity.name);
  assert.equal(state.items.find(i=>i.id===bug.id)?.status,bug.status);
});
test('清空示例只移除示例，保留真实管理员及用户新增内容', () => {
  const state = createSeed(identity);
  state.docs.push({...state.docs[0],id:'real-doc',isDemo:false,title:'真实文档'});
  const next = cleanDemo(state);
  assert.equal(next.docs.length,1); assert.equal(next.docs[0].id,'real-doc');
  assert.equal(next.members[0].id,'owner'); assert.equal(next.members.length,1);
  assert.equal(next.demo,false);
});
