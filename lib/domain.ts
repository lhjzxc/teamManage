import type {Workspace,WorkItem,TestCase,Release,Identity,Action,Member} from './model.ts';
import {STATUS,PRIORITY,DISCIPLINES,uid} from './model.ts';
import {mergeRecord} from './editing.ts';
export function canInitializeWorkspace(identity:Identity,ownerEmail:string){const expected=ownerEmail.trim().toLowerCase();return Boolean(expected)&&identity.email.trim().toLowerCase()===expected;}
export function traceStage(state:Workspace,requirementId:string,discipline:string):{status:WorkItem['status']|null;items:WorkItem[]}{
  const items=state.items.filter(i=>i.kind==='task'&&i.requirementId===requirementId&&i.discipline===discipline&&!i.archived&&i.status!=='cancelled');
  if(!items.length)return {status:null,items};
  const status=items.every(i=>i.status==='done')?'done':items.some(i=>i.status==='blocked')?'blocked':items.some(i=>i.status==='progress')?'progress':items.some(i=>i.status==='review')?'review':'todo';
  return {status,items};
}

export function summarize(items:WorkItem[]) {
  const active = items.filter(i=>!i.archived&&i.status!=='cancelled');
  const done = active.filter(i=>i.status==='done').length;
  const today = new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});
  return {total:active.length,done,percent:active.length?Math.round(done/active.length*100):0,blocked:active.filter(i=>i.status==='blocked').length,overdue:active.filter(i=>i.status!=='done'&&i.dueDate&&i.dueDate<today).length,bugs:active.filter(i=>i.kind==='bug'&&i.status!=='done').length};
}
export function testSummary(tests:TestCase[]) {
  const executed = tests.filter(t=>t.result==='pass'||t.result==='fail').length;
  const passed = tests.filter(t=>t.result==='pass').length;
  return {total:tests.length,executed,passed,pending:tests.length-executed,percent:executed?Math.round(passed/executed*100):0};
}
export function canRelease(state:Workspace,release:Release) {
  const reasons:string[] = [];
  if(!release.itemIds.length) reasons.push('尚未选择交付工作项');
  const unfinished = release.itemIds.filter(id=>!state.items.some(i=>i.id===id&&i.projectId===release.projectId&&!i.archived&&i.status==='done'));
  if(unfinished.length) reasons.push(`${unfinished.length} 项交付尚未完成验收`);
  if(!release.testIds.length) reasons.push('尚未关联测试用例');
  const untested=release.testIds.filter(id=>!state.tests.some(t=>t.id===id&&t.projectId===release.projectId&&t.result==='pass'));
  if(untested.length) reasons.push(`${untested.length} 项测试尚未通过`);
  const bugs=state.items.filter(i=>i.projectId===release.projectId&&i.kind==='bug'&&!i.archived&&['urgent','high'].includes(i.priority)&&!['done','cancelled'].includes(i.status));
  if(bugs.length) reasons.push(`${bugs.length} 个严重 Bug 尚未关闭`);
  return {ready:reasons.length===0,reasons};
}
export function authorize(state:Workspace,identity:Identity,write=false):Member {
  const member=state.members.find(m=>m.id===identity.userId||(!m.isDemo&&m.email.toLowerCase()===identity.email.toLowerCase()));
  if(!member) throw new Error('你尚未加入此工作区，请联系管理员登记邮箱。');
  if(write&&member.role==='viewer') throw new Error('当前账号为只读成员，不能修改内容。');
  return member;
}
const text=(v:unknown,label:string,max=500,required=false)=>{
  if(typeof v!=='string'||v.length>max||(required&&!v.trim())) throw new Error(`${label}不能为空或超过 ${max} 字符`);
  return v.trim();
};
const date=(v:unknown)=>{const s=text(v,'日期',10);if(s&&(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number.isNaN(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s))throw new Error('日期格式无效');return s;};
const oneOf=(v:string,values:string[],label:string)=>{if(!values.includes(v))throw new Error(`${label}无效`);return v;};
const safeUrl=(v:string)=>{const s=text(v??'','链接',2000);if(s){let u:URL;try{u=new URL(s);}catch{throw new Error('请输入完整的 HTTP/HTTPS 链接');}if(!['http:','https:'].includes(u.protocol))throw new Error('仅支持 HTTP/HTTPS 链接');}return s;};
const replace=<T extends {id:string}>(list:T[],value:T)=>{const i=list.findIndex(x=>x.id===value.id);if(i<0)list.unshift(value);else list[i]=value;};

export function applyAction(original:Workspace,action:Action,identity:Identity):Workspace {
  const me=authorize(original,identity,true);
  const state=structuredClone(original); const now=new Date().toISOString();let log='';let targetId='';
  if(action.type.endsWith('.save')&&action.base){
    const entity=action.type.split('.')[0];const collection=({item:'items',doc:'docs',project:'projects',test:'tests',member:'members',release:'releases'} as const)[entity as 'item'];
    const incoming=(action as any)[entity];const old=collection?(state[collection] as any[]).find(v=>v.id===incoming?.id):null;
    if(old)action={...action,[entity]:mergeRecord(action.base,old,incoming)};
  }
  const admin=()=>{if(me.role!=='admin')throw new Error('只有管理员可以进行此操作');};
  const project=(id:string,optional=false)=>{if((!optional||id)&&!state.projects.some(p=>p.id===id))throw new Error('项目不存在');};
  const member=(id:string)=>{if(id&&!state.members.some(m=>m.id===id))throw new Error('负责人不存在');};
  const requirement=(id:string,pid:string)=>{if(id&&!state.items.some(i=>i.id===id&&i.kind==='requirement'&&i.projectId===pid&&!i.archived))throw new Error('关联需求不存在或属于其他项目');};
  switch(action.type) {
    case 'item.save': {
      const input=action.item;if(!input)throw new Error('缺少工作项');
      const old=state.items.find(i=>i.id===input.id);project(input.projectId);member(input.assigneeId);
      const kind=oneOf(input.kind,['requirement','task','bug'],'工作项类型') as WorkItem['kind'];
      if(old&&kind!==old.kind)throw new Error('不能改变现有工作项类型');
      const status=oneOf(input.status,Object.keys(STATUS),'状态') as WorkItem['status'];
      if(kind!=='bug'&&status==='resolved')throw new Error('只有 Bug 可以进入待复测');
      requirement(input.requirementId,input.projectId);
      if(input.requirementId&&input.requirementId===input.id)throw new Error('不能关联自己');
      const item:WorkItem={id:old?.id??uid(),code:old?.code??`${kind==='bug'?'BUG':kind==='requirement'?'REQ':'TP'}-${Math.max(100,...state.items.map(i=>Number(i.code.split('-').pop())||0))+1}`,kind,title:text(input.title,'标题',160,true),description:text(input.description??'','说明',20000),projectId:input.projectId,assigneeId:input.assigneeId,discipline:oneOf(input.discipline,DISCIPLINES,'工作类型'),status,priority:oneOf(input.priority,Object.keys(PRIORITY),'优先级') as WorkItem['priority'],dueDate:date(input.dueDate),requirementId:input.requirementId,acceptance:text(input.acceptance??'','验收标准',5000),blockedReason:text(input.blockedReason??'','阻塞原因',2000),url:safeUrl(input.url),comments:old?.comments??[],createdAt:old?.createdAt??now,completedAt:status==='done'?(old?.completedAt??now):undefined,archived:old?.archived??false,isDemo:false};
      if(status==='blocked'&&!item.blockedReason)throw new Error('请写明阻塞原因，方便其他同事协助');
      replace(state.items,item);targetId=item.id;log=`${old?'更新':'创建'}了「${item.title}」${old&&old.status!==status?` · ${STATUS[status]}`:''}`;break;
    }
    case 'item.archive': {
      const item=state.items.find(i=>i.id===action.id);if(!item)throw new Error('工作项不存在');
      item.archived=!item.archived;log=`${item.archived?'归档':'恢复'}了「${item.title}」`;targetId=item.id;break;
    }
    case 'comment.add': {
      const item=state.items.find(i=>i.id===action.id);if(!item)throw new Error('工作项不存在');
      item.comments.push({id:uid(),author:me.name,text:text(action.text,'评论',3000,true),at:now});item.isDemo=false;log=`评论了「${item.title}」`;targetId=item.id;break;
    }
    case 'project.save': {
      const p=action.project;if(!p)throw new Error('缺少项目');member(p.ownerId);const old=state.projects.find(v=>v.id===p.id);
      if(!/^#[0-9a-f]{6}$/i.test(p.color))throw new Error('项目颜色无效');
      const value={id:old?.id??uid(),name:text(p.name,'项目名称',80,true),description:text(p.description,'项目说明',2000),ownerId:p.ownerId,dueDate:date(p.dueDate),color:p.color,isDemo:false};
      replace(state.projects,value);log=`${old?'更新':'创建'}了项目「${value.name}」`;break;
    }
    case 'doc.save': {
      const d=action.doc;if(!d)throw new Error('缺少文档');project(d.projectId,true);const old=state.docs.find(v=>v.id===d.id);
      const value={id:old?.id??uid(),title:text(d.title,'文档标题',160,true),category:text(d.category,'分类',40,true),content:text(d.content,'文档内容',100000,true),projectId:d.projectId,author:me.name,updatedAt:now,version:(old?.version??0)+1,history:old?[{content:old.content,at:old.updatedAt,author:old.author,version:old.version},...old.history].slice(0,20):[],isDemo:false};
      replace(state.docs,value);log=`${old?'更新':'创建'}了文档「${value.title}」`;targetId=value.id;break;
    }
    case 'test.save': {
      const t=action.test;if(!t)throw new Error('缺少用例');project(t.projectId);member(t.assigneeId);requirement(t.requirementId,t.projectId);const old=state.tests.find(v=>v.id===t.id);
      const value={id:old?.id??uid(),title:text(t.title,'用例名称',160,true),projectId:t.projectId,requirementId:t.requirementId,assigneeId:t.assigneeId,steps:text(t.steps,'测试步骤',10000,true),expected:text(t.expected,'预期结果',5000,true),result:oneOf(t.result,['pending','pass','fail','blocked'],'测试结果') as TestCase['result'],isDemo:false};
      replace(state.tests,value);log=`更新了测试「${value.title}」`;targetId=value.id;break;
    }
    case 'member.save': {
      admin();const m=action.member;if(!m)throw new Error('缺少成员');const old=state.members.find(v=>v.id===m.id);
      const email=text(m.email,'邮箱',254,true).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('邮箱格式无效');
      if(state.members.some(v=>v.email.toLowerCase()===email&&v.id!==m.id))throw new Error('该邮箱已加入工作区');
      if(old?.id===state.ownerId&&(m.role!=='admin'||email!==old.email.toLowerCase()))throw new Error('不能更改工作区创建者的权限或登录邮箱');
      const value={id:old?.id??uid(),name:text(m.name,'成员姓名',50,true),email,role:oneOf(m.role,['admin','member','viewer'],'角色') as Member['role'],discipline:text(m.discipline,'职能',40,true),color:old?.color??'#6b83bc',isDemo:false};
      replace(state.members,value);log=`更新了成员「${value.name}」的资料`;break;
    }
    case 'release.save': {
      const r=action.release;if(!r)throw new Error('缺少版本');project(r.projectId);const old=state.releases.find(v=>v.id===r.id);if(old?.status==='published')throw new Error('已发布版本保留交付快照，不能编辑');
      if(!Array.isArray(r.itemIds)||!Array.isArray(r.testIds))throw new Error('关联内容格式错误');
      const value={id:old?.id??uid(),name:text(r.name,'版本名称',100,true),description:text(r.description,'版本说明',5000),date:date(r.date),projectId:r.projectId,itemIds:[...new Set(r.itemIds)].filter(id=>state.items.some(i=>i.id===id&&i.projectId===r.projectId&&!i.archived)),testIds:[...new Set(r.testIds)].filter(id=>state.tests.some(t=>t.id===id&&t.projectId===r.projectId)),status:'planning' as const,isDemo:false};
      replace(state.releases,value);log=`保存了版本「${value.name}」`;break;
    }
    case 'release.publish': {
      admin();const r=state.releases.find(v=>v.id===action.id);if(!r)throw new Error('版本不存在');if(r.status==='published')throw new Error('此版本已经发布');
      const gate=canRelease(state,r);if(!gate.ready)throw new Error(gate.reasons.join('；'));r.status='published';r.publishedAt=now;log=`确认发布了版本「${r.name}」`;break;
    }
    case 'workspace.name': admin();state.name=text(action.text,'工作区名称',60,true);log='更新了工作区名称';break;
    case 'demo.clear': admin();Object.assign(state,cleanDemo(state));log='清除了示例数据，开始真实协作';break;
    default:throw new Error('不支持的操作');
  }
  state.activities.unshift({id:uid(),actor:me.name,text:log,at:now,targetId});state.activities=state.activities.slice(0,150);
  return state;
}
export function cleanDemo(original:Workspace):Workspace {
  const state=structuredClone(original);
  const realAuthor=(name:string)=>original.members.some(m=>!m.isDemo&&m.name===name);
  const attached=(id:string)=>original.attachments.some(f=>f.targetId===id);
  // The initial seed has no comments or attachments. Retain legacy commented targets
  // regardless of the author's current display name, which can change over time.
  const itemIds=new Set(state.items.filter(i=>!i.isDemo||attached(i.id)||i.comments.length>0).map(i=>i.id));
  const testIds=new Set(state.tests.filter(t=>!t.isDemo).map(t=>t.id));
  state.docs=state.docs.filter(d=>!d.isDemo||attached(d.id)||realAuthor(d.author)||d.history.length>0).map(d=>({...d,isDemo:false}));
  state.releases=state.releases.filter(r=>!r.isDemo);
  for(const release of state.releases){release.itemIds.forEach(id=>itemIds.add(id));release.testIds.forEach(id=>testIds.add(id));}
  state.tests=state.tests.filter(t=>testIds.has(t.id)).map(t=>({...t,isDemo:false}));
  for(const testcase of state.tests)if(testcase.requirementId)itemIds.add(testcase.requirementId);
  const byId=new Map(original.items.map(i=>[i.id,i]));const queue=[...itemIds];
  for(let index=0;index<queue.length;index++){const parentId=byId.get(queue[index])?.requirementId;if(parentId&&!itemIds.has(parentId)){itemIds.add(parentId);queue.push(parentId);}}
  state.items=state.items.filter(i=>itemIds.has(i.id)).map(i=>({...i,isDemo:false}));
  const projectIds=new Set([...state.items,...state.tests,...state.releases,...state.docs].map(i=>i.projectId));
  state.projects=state.projects.filter(p=>!p.isDemo||projectIds.has(p.id)).map(p=>({...p,name:p.isDemo?`${p.name}（保留关联）`:p.name,isDemo:false}));
  state.members=state.members.filter(m=>!m.isDemo);state.activities=state.activities.filter(a=>!a.isDemo);state.demo=false;
  const hasProject=(id:string)=>state.projects.some(p=>p.id===id);const hasMember=(id:string)=>state.members.some(m=>m.id===id);const hasReq=(id:string)=>state.items.some(i=>i.id===id&&i.kind==='requirement');
  state.projects.forEach(p=>{if(!hasMember(p.ownerId))p.ownerId=state.ownerId;});
  state.items.forEach(i=>{if(!hasMember(i.assigneeId))i.assigneeId='';if(!hasReq(i.requirementId))i.requirementId='';});
  state.tests.forEach(t=>{if(!hasMember(t.assigneeId))t.assigneeId='';if(!hasReq(t.requirementId))t.requirementId='';});
  state.docs.forEach(d=>{if(!hasProject(d.projectId))d.projectId='';});
  state.releases.forEach(r=>{r.itemIds=r.itemIds.filter(id=>state.items.some(i=>i.id===id));r.testIds=r.testIds.filter(id=>state.tests.some(t=>t.id===id));});
  return state;
}
