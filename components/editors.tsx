'use client';
import {useState,useEffect,useRef} from 'react';
import {Save,MessageSquare,Paperclip,ExternalLink} from 'lucide-react';
import type {Workspace,Action,Member,WorkItem} from '../lib/model';
import {STATUS,PRIORITY,DISCIPLINES} from '../lib/model';
import {hasUnsavedChanges,planEditorSave} from '../lib/editing';
import {createEditorDraft,EDITOR_DRAFT_KEY} from '../lib/editor-draft';
import type {DraftEditorType} from '../lib/editor-draft';
import {loginPagePath} from '../lib/auth-paths';
import {Modal,Field,Select,Avatar,relativeTime} from './ui';

export type EditorType=DraftEditorType;
export type Editor={type:EditorType;value:any;draft?:any;comment?:string};
const labels={item:'工作项',project:'项目',doc:'文档',test:'测试用例',member:'成员',release:'交付版本'};
export default function RecordEditor({editor,state,me,busy,error,sessionExpired=false,onClose,onSave,onAction,onUpload}:{editor:Editor;state:Workspace;me:Member;busy:boolean;error:string;sessionExpired?:boolean;onClose:()=>void;onSave:(action:Action)=>Promise<boolean>;onAction:(action:Action)=>Promise<boolean>;onUpload:(file:File,id:string)=>void}){
  const {type}=editor; const [v,setV]=useState<any>(structuredClone(editor.draft??editor.value));const [comment,setComment]=useState(editor.comment??'');const [localWarning,setLocalWarning]=useState('');
  const dirty=hasUnsavedChanges(type,editor.value,v)||Boolean(comment.trim());const preservingForLogin=useRef(false);
  useEffect(()=>{if(!dirty)return;const unload=(event:BeforeUnloadEvent)=>{if(preservingForLogin.current)return;event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',unload);return()=>window.removeEventListener('beforeunload',unload);},[dirty]);
  const requestClose=()=>{if(busy)return;if(!dirty||window.confirm('你有尚未保存的修改，确定放弃并关闭？'))onClose();};
  const set=(key:string,value:any)=>setV((old:any)=>({...old,[key]:value}));
  const disabled=me.role==='viewer';
  const submit=async(e:React.FormEvent)=>{e.preventDefault();const decision=planEditorSave(type,v,editor.value,comment);if(decision.error){setLocalWarning(decision.error);return;}setLocalWarning('');if(decision.action&&await onSave(decision.action))onClose();};
  const preserveForLogin=(event:React.MouseEvent<HTMLAnchorElement>)=>{try{sessionStorage.setItem(EDITOR_DRAFT_KEY,JSON.stringify(createEditorDraft(type,editor.value,v,comment,me.id)));preservingForLogin.current=true;}catch{event.preventDefault();setLocalWarning('浏览器无法暂存草稿，请先复制未保存的内容，再重新登录。');}};
  const field=(key:string,label:string,required=false,full=false,multiline=false)=> <Field key={key} label={label} full={full}>{multiline?<textarea rows={key==='content'?18:4} required={required} value={v[key]??''} disabled={disabled} onChange={e=>set(key,e.target.value)}/>:<input required={required} value={v[key]??''} disabled={disabled} type={key==='email'?'email':key==='dueDate'||key==='date'?'date':key==='url'?'url':'text'} maxLength={key==='title'?160:undefined} onChange={e=>set(key,e.target.value)}/>}</Field>;
  const select=(key:string,label:string,options:{id:string;name:string}[],empty?:string)=> <Field key={key} label={label}><Select value={v[key]??''} disabled={disabled} required={!empty} onChange={e=>{set(key,e.target.value);if(key==='projectId'){set('requirementId','');set('itemIds',[]);set('testIds',[]);}}}>{empty&&<option value="">{empty}</option>}{options.map(o=><option value={o.id} key={o.id}>{o.name}</option>)}</Select></Field>;
  const projectSelect=select('projectId','所属项目',state.projects,'选择项目');
  const assignee=select('assigneeId','负责人',state.members,'待分配');
  const requirement=select('requirementId','关联需求',state.items.filter(i=>i.kind==='requirement'&&i.projectId===v.projectId&&i.id!==v.id&&!i.archived).map(i=>({id:i.id,name:`${i.code} · ${i.title}`})),'不关联需求');
  const item=type==='item'?state.items.find(i=>i.id===v.id):undefined;
  const attachments=state.attachments.filter(f=>f.targetId===v.id);
  return <Modal wide={type==='doc'||type==='item'||type==='release'} title={`${v.id?'查看与编辑':'新建'}${labels[type]}`} onClose={requestClose}>
    <form onSubmit={submit}>
      <div className="editor-body"><div className="form-grid">
      {type==='item'&&<>
        {field('title',v.kind==='bug'?'Bug 标题':'工作项标题',true,true)}
        {projectSelect}{assignee}
        {select('discipline','工作类型',DISCIPLINES.map(d=>({id:d,name:d})))}
        {select('priority','优先级',Object.entries(PRIORITY).map(([id,name])=>({id,name})))}
        {select('status','当前状态',Object.entries(STATUS).filter(([id])=>v.kind==='bug'||id!=='resolved').map(([id,name])=>({id,name})))}
        {field('dueDate','截止日期')}
        {v.kind!=='requirement'&&requirement}
        {v.status==='blocked'&&field('blockedReason','阻塞原因 · 需要谁协助',true,true,true)}
        {field('description',v.kind==='bug'?'复现步骤、实际结果与运行环境':'工作说明',false,true,true)}
        {field('acceptance','验收标准 / 预期结果',false,true,true)}
        {field('url','设计稿、接口文档或代码链接',false,true)}
        {/^https?:\/\//i.test(v.url??'')&&<a className="text-link field-full" href={v.url} target="_blank" rel="noreferrer"><ExternalLink size={15}/>打开关联链接</a>}
      </>}
      {type==='project'&&<>{field('name','项目名称',true,true)}{field('description','项目目标与范围',false,true,true)}{select('ownerId','项目负责人',state.members,'待分配')}{field('dueDate','计划交付日')}<Field label="项目颜色"><input type="color" value={v.color} disabled={disabled} onChange={e=>set('color',e.target.value)}/></Field></>}
      {type==='doc'&&<>{field('title','文档标题',true,true)}{projectSelect}{select('category','文档分类',['团队指南','产品文档','设计文档','技术文档','测试文档','会议记录','其他'].map(d=>({id:d,name:d})))}{field('content','文档内容 · 支持 Markdown 文本',true,true,true)}</>}
      {type==='test'&&<>{field('title','测试用例名称',true,true)}{projectSelect}{assignee}{requirement}{select('result','执行结果',[{id:'pending',name:'未执行'},{id:'pass',name:'通过'},{id:'fail',name:'不通过'},{id:'blocked',name:'受阻'}])}{field('steps','测试步骤',true,true,true)}{field('expected','预期结果',true,true,true)}</>}
      {type==='member'&&<><p className="field-full muted">登记成员的 ChatGPT 登录邮箱。站点的访问范围仍需在 Sites 分享设置中配置；这里不会自动发送邀请。</p>{field('name','成员姓名',true)}{field('email','登录邮箱',true)}{select('discipline','职能',[...DISCIPLINES,'访客'].map(d=>({id:d,name:d})))}{select('role','工作区角色',[{id:'admin',name:'管理员 · 管理成员与交付'},{id:'member',name:'成员 · 编辑工作内容'},{id:'viewer',name:'只读 · 查看工作内容'}])}</>}
      {type==='release'&&<>
        {field('name','版本名称',true,true)}{projectSelect}{field('date','计划交付日')}{field('description','交付说明',false,true,true)}
        <Field label="本次交付工作项" full><div className="checklist">{state.items.filter(i=>i.projectId===v.projectId&&!i.archived&&i.status!=='cancelled').map(i=><label key={i.id}><input type="checkbox" disabled={disabled} checked={(v.itemIds??[]).includes(i.id)} onChange={e=>set('itemIds',e.target.checked?[...(v.itemIds??[]),i.id]:v.itemIds.filter((id:string)=>id!==i.id))}/><span className="mono">{i.code}</span>{i.title}</label>)}</div></Field>
        <Field label="验收测试清单" full><div className="checklist">{state.tests.filter(t=>t.projectId===v.projectId).map(t=><label key={t.id}><input type="checkbox" disabled={disabled} checked={(v.testIds??[]).includes(t.id)} onChange={e=>set('testIds',e.target.checked?[...(v.testIds??[]),t.id]:v.testIds.filter((id:string)=>id!==t.id))}/>{t.title}</label>)}</div></Field>
      </>}
      </div>
      {(type==='item'||type==='doc')&&v.id&&<section className="editor-section"><h3><Paperclip size={16}/>附件 <span className="muted">{attachments.length}</span></h3>{attachments.map(f=><a key={f.id} href={`/api/files/${f.id}`} className="attachment"><Paperclip size={14}/>{f.name}<small>{Math.ceil(f.size/1024)} KB</small></a>)}{!disabled&&<label className="upload-btn">上传附件 · 最大 10 MB<input type="file" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)onUpload(file,v.id);e.target.value='';}}/></label>}</section>}
      {type==='item'&&item&&<section className="editor-section"><h3><MessageSquare size={16}/>协作记录 <span className="muted">{item.comments.length}</span></h3>{item.comments.length===0&&<p className="muted">交付说明、评审结论和需要的帮助，都可以记录在这里。</p>}{item.comments.map(c=><div className="comment" key={c.id}><Avatar member={state.members.find(m=>m.name===c.author)}/><div><strong>{c.author}</strong><small>{relativeTime(c.at)}</small><p>{c.text}</p></div></div>)}{!disabled&&<div className="comment-input"><textarea aria-label="评论内容" placeholder="添加评论，让协作有迹可循…" value={comment} onChange={e=>{setComment(e.target.value);setLocalWarning('');}}/><button type="button" className="btn" disabled={busy||!comment.trim()} onClick={async()=>{if(await onAction({type:'comment.add',id:item.id,text:comment}))setComment('');}}>发表评论</button></div>}</section>}
      </div>
      <footer className="modal-footer"><div>{(localWarning||error)&&<p className="form-error" role="alert">{localWarning||error}</p>}{sessionExpired&&<a className="reauth-link" href={loginPagePath()} target="_top" onClick={preserveForLogin}>保留草稿并重新登录</a>}{editor.value.isDemo&&<span className="demo-small">示例内容</span>}{type==='item'&&v.id&&!disabled&&<button className="text-btn" type="button" disabled={busy} onClick={async()=>{if(dirty&&!window.confirm('当前修改尚未保存，确定放弃修改并继续归档操作？'))return;if(await onAction({type:'item.archive',id:v.id}))onClose();}}>{item?.archived?'恢复归档':'归档工作项'}</button>}</div><div className="button-row"><button type="button" className="btn" disabled={busy} onClick={requestClose}>关闭</button>{!disabled&&<button className="btn btn-primary" type="submit" disabled={busy}><Save size={16}/>{busy?'正在保存…':'保存更改'}</button>}</div></footer>
    </form>
  </Modal>;
}
