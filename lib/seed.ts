import type {Identity,Workspace,WorkItem} from './model.ts';

export function createSeed(identity:Identity):Workspace {
  const now = new Date();
  const day = (offset:number) => {const d = new Date(now); d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10);};
  const members:Workspace['members'] = [
    {id:identity.userId,name:identity.name,email:identity.email,role:'admin',discipline:'产品',color:'#117965'},
    ...[['林知夏','产品','#eaad60'],['陈一鸣','UI 设计','#ab9cdb'],['周予安','前端','#699bd8'],['许星河','后端','#62b3a5'],['苏晚晴','测试','#de94aa']].map(([name,discipline,color],i)=>({id:`m${i+1}`,name,discipline,color,email:`demo${i+1}@example.com`,role:'member' as const,isDemo:true})),
  ];
  const projects:Workspace['projects'] = [
    {id:'p1',name:'云端协作平台',description:'让团队从需求到交付，在一个地方高效协作。',color:'#17866f',ownerId:'m1',dueDate:day(12),isDemo:true},
    {id:'p2',name:'品牌官网 2.0',description:'焕新品牌表达，优化内容管理与访问体验。',color:'#6885d2',ownerId:'m2',dueDate:day(5),isDemo:true},
    {id:'p3',name:'移动端体验升级',description:'打磨核心使用路径，提升移动端交互体验。',color:'#b088cf',ownerId:'m3',dueDate:day(21),isDemo:true},
  ];
  const items:WorkItem[] = [];
  const groups = [
    ['统一身份登录','需求评审与验收标准','登录页与空状态设计','登录表单与校验','用户鉴权接口','登录流程回归测试'],
    ['项目协作空间','协作权限需求确认','项目详情交互设计','项目列表与筛选','项目成员权限接口','项目权限测试'],
    ['消息通知中心','通知场景与优先级','通知中心视觉设计','消息列表与未读状态','通知订阅与消息接口','消息通知测试'],
    ['品牌首页焕新','首页内容与转化路径','首页响应式视觉稿','首页组件开发','内容管理接口','多端兼容性验证'],
    ['移动端工作台','移动端信息架构','工作台交互原型','移动布局适配','聚合数据接口','移动端验收测试'],
    ['文档知识空间','文档目录与权限方案','文档阅读体验设计','文档编辑与搜索','文档存储与版本接口','文档权限回归测试'],
  ];
  const stages = ['产品','UI 设计','前端','后端','测试'];
  for (let g=0;g<groups.length;g++) {
    const projectId = g===3?'p2':g===4?'p3':'p1';
    const reqId = `r${g+1}`;
    items.push({id:reqId,code:`REQ-${101+g}`,kind:'requirement',title:groups[g][0],description:'明确用户场景与交付范围，关联设计、开发和测试工作。',projectId,assigneeId:'m1',discipline:'产品',status:g<2?'done':g<4?'review':'progress',priority:g===0?'high':'normal',dueDate:day(g+3),requirementId:'',acceptance:'所有关联任务通过验收；关键场景测试通过；严重 Bug 已关闭。',blockedReason:'',url:'',comments:[],createdAt:day(-12),isDemo:true,completedAt:g<2?`${day(g-5)}T07:00:00.000Z`:undefined});
    for(let j=0;j<5;j++) {
      const status:WorkItem['status'] = g<2?'done':g===2?(j<3?'done':j===3?'review':'todo'):g===3?(j<2?'done':j===2?'progress':j===3?'blocked':'todo'):g===4?(j===0?'done':j===1?'progress':'todo'):(j<2?'done':j===2?'progress':'todo');
      const completed = status==='done';
      items.push({id:`t${g*5+j+1}`,code:`TP-${201+g*5+j}`,kind:'task',title:groups[g][j+1],description:'按照需求说明完成本项交付，并在完成后提交验收。',projectId,assigneeId:j===0&&g===5?identity.userId:`m${j+1}`,discipline:stages[j],status,priority:j===2?'high':'normal',dueDate:day(status==='blocked'?-1:status==='progress'?2:g+4),requirementId:reqId,acceptance:'交付物可查看，相关场景验证通过。',blockedReason:status==='blocked'?'等待内容字段确认，需产品同学协助。':'',url:'',comments:[],createdAt:day(-10),completedAt:completed?`${day(-6+(g+j)%7)}T08:30:00.000Z`:undefined,isDemo:true});
    }
  }
  const bugTitles = ['登录失效后未正确返回原页面','Safari 下筛选菜单位置偏移','消息列表偶发重复加载','移动端键盘遮挡提交按钮','文档长标题换行异常','头像上传失败后缺少提示'];
  bugTitles.forEach((title,i)=>items.push({id:`b${i+1}`,code:`BUG-${31+i}`,kind:'bug',title,description:'复现步骤：\n1. 打开相关功能页面\n2. 执行对应操作\n3. 观察实际结果\n\n实际结果：当前行为与预期不一致。\n环境：Chrome / Safari，测试环境。',projectId:i===1?'p2':i===3?'p3':'p1',assigneeId:i===0?identity.userId:i%2===0?'m4':'m3',discipline:i%2===0?'后端':'前端',status:i===0?'progress':i===1?'resolved':i===4?'done':'todo',priority:i===0?'urgent':i===3?'high':'normal',dueDate:day(i===0?-1:i+2),requirementId:i===1?'r4':i===3?'r5':i===4?'r6':i===5?'r1':`r${i+1}`,acceptance:'复现步骤验证通过，测试人员确认后关闭。',blockedReason:'',url:'',comments:[],createdAt:day(-3),completedAt:i===4?`${day(-1)}T08:00:00Z`:undefined,isDemo:true}));
  const docs:Workspace['docs'] = [
    {id:'d1',title:'团队工作台 · 新成员使用指南',category:'团队指南',projectId:'',author:'林知夏',updatedAt:now.toISOString(),version:1,history:[],isDemo:true,content:'# 欢迎加入同频\n\n在这里，所有工作都有清晰的来龙去脉。\n\n## 每天开始工作\n1. 打开「我的工作」，查看分配给自己的任务。\n2. 开始处理时，将状态改为「进行中」。\n3. 遇到困难，标记「受阻」并写明原因。\n4. 提交交付物链接，填写说明，再交给下一位同事验收。\n\n## 如何看懂进度\n「开发完成」并不代表「已经上线」。需求要经过设计、开发、测试、验收，最终纳入版本发布。\n\n## 如何提交 Bug\n写清复现步骤、预期结果、实际结果和环境，并附上截图。修复后进入「待复测」，测试确认通过后才能标记完成。\n\n这些项目、任务和成员均为示例。管理员可在设置中清除示例，开始记录真实工作。'},
    {id:'d2',title:'协作平台 v1.2 产品需求说明',category:'产品文档',projectId:'p1',author:'林知夏',updatedAt:now.toISOString(),version:1,history:[],isDemo:true,content:'# 协作平台 v1.2\n\n## 项目目标\n统一身份登录、项目空间和消息通知，减少团队信息分散。\n\n## 本期范围\n- 账号登录和身份验证\n- 项目列表、成员与权限\n- 站内通知中心\n\n## 验收标准\n核心使用路径测试通过，严重 Bug 已关闭，并由需求负责人确认。\n\n## 待确定事项\n通知保留时长和批量已读交互需进一步评审。'},
    {id:'d3',title:'设计规范与交付检查清单',category:'设计文档',projectId:'p2',author:'陈一鸣',updatedAt:now.toISOString(),version:1,history:[],isDemo:true,content:'# 设计交付检查清单\n\n- 页面常规、空、加载、错误状态均有说明\n- 桌面和移动端布局已确认\n- 交互和文案已评审\n- 关键操作支持键盘访问\n- 设计稿链接记录在对应任务中\n\n## 评审约定\n所有结论记录在任务评论，避免只停留在聊天中。'},
    {id:'d4',title:'接口联调与测试环境说明',category:'技术文档',projectId:'p1',author:'许星河',updatedAt:now.toISOString(),version:1,history:[],isDemo:true,content:'# 接口联调说明\n\n## 联调准备\n前后端应共同确认接口字段、错误码和权限边界。\n\n## 提测检查\n- 必需接口已可用\n- 关键异常路径有明确提示\n- 测试数据和复现条件已说明\n- 关联需求和验收标准已补全\n\n不要在文档中粘贴密钥、密码或访问令牌。'},
  ];
  const tests:Workspace['tests'] = items.filter(i=>i.kind==='requirement').flatMap((r,i)=>[0,1].map(j=>({id:`case${i*2+j+1}`,title:`${r.title} · ${j===0?'核心流程':'异常与权限'}`,projectId:r.projectId,requirementId:r.id,assigneeId:'m5',steps:j===0?'打开功能入口\n按正常路径完成操作\n查看结果':'使用无权限账号访问\n提交不完整数据\n查看错误提示',expected:j===0?'操作完成，数据正确保存，页面反馈明确。':'拒绝无权限操作，错误提示清晰且不会丢失输入。',result:(i<2?'pass':i===2&&j===0?'fail':'pending') as 'pass'|'fail'|'pending',isDemo:true})));
  const workspace:Workspace = {ownerId:identity.userId,name:'星辰产品团队',demo:true,members,projects,items,docs,tests,releases:[{id:'v1',name:'协作平台 v1.2',projectId:'p1',date:day(12),description:'统一登录、协作空间与消息通知体验升级。',itemIds:items.filter(i=>i.projectId==='p1'&&i.kind!=='bug'&&i.requirementId!=='r6'&&i.id!=='r6').map(i=>i.id),testIds:tests.filter(t=>t.projectId==='p1'&&t.requirementId!=='r6').map(t=>t.id),status:'planning',isDemo:true}],activities:[{id:'a1',actor:'苏晚晴',text:'完成了统一身份登录的核心流程测试',at:new Date(now.getTime()-18*60000).toISOString(),targetId:'r1'},{id:'a2',actor:'周予安',text:'将「消息列表与未读状态」标记为已完成',at:new Date(now.getTime()-52*60000).toISOString(),targetId:'t13'},{id:'a3',actor:'陈一鸣',text:'更新了设计规范与交付检查清单',at:new Date(now.getTime()-105*60000).toISOString(),targetId:'d3'},{id:'a4',actor:'林知夏',text:'确认了品牌官网 2.0 的本期交付范围',at:new Date(now.getTime()-180*60000).toISOString(),targetId:'r4'}],attachments:[]}; workspace.activities=workspace.activities.map(a=>({...a,isDemo:true})); return workspace;
}
