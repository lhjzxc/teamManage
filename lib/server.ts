import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../app/chatgpt-auth';
import {createSeed} from './seed';
import {authorize,canInitializeWorkspace} from './domain';
import type {Workspace,Identity} from './model';
import {encodeSnapshot,decodeSnapshot} from './persistence';

export class ApiError extends Error {status:number;constructor(status:number,message:string){super(message);this.status=status;}}
export async function currentIdentity():Promise<Identity> {
  const user=await getChatGPTUser();if(!user)throw new ApiError(401,'请先登录后再使用工作台。');
  return {userId:user.userId,email:user.email,name:user.fullName??user.email.split('@')[0]};
}
export async function loadWorkspace(identity:Identity) {
  if(!env.DB)throw new ApiError(503,'共享数据库尚未连接。');
  const read=()=>env.DB!.batch([
    env.DB!.prepare('SELECT data, revision FROM workspaces WHERE id = ?').bind('main'),
    env.DB!.prepare("SELECT c.data FROM workspace_chunks c JOIN workspaces w ON w.id = c.workspace_id AND json_extract(w.data, '$.token') = c.token WHERE w.id = ? ORDER BY c.part").bind('main'),
  ]);
  let rows=await read();let row=rows[0].results[0] as {data:string;revision:number}|undefined;
  if(!row){
    const ownerEmail=env.WORKSPACE_OWNER_EMAIL??(process.env.NODE_ENV==='development'?'seedy@sites.test':'');
    if(!ownerEmail)throw new ApiError(503,'管理员初始化尚未配置，请联系站点拥有者。');
    if(!canInitializeWorkspace(identity,ownerEmail))throw new ApiError(403,'工作区尚未初始化，请站点拥有者先登录。');
    const initial=createSeed(identity);
    const {parts}=encodeSnapshot(initial);const token=crypto.randomUUID();const head=JSON.stringify({storage:'chunked-v1',token,parts:parts.length});
    await env.DB.batch([
      env.DB.prepare('INSERT OR IGNORE INTO workspaces (id,data,revision) VALUES (?,?,1)').bind('main',head),
      ...parts.map((part,index)=>env.DB!.prepare('INSERT OR IGNORE INTO workspace_chunks (workspace_id,token,part,data) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM workspaces WHERE id = ? AND data = ?)').bind('main',token,index,part,'main',head)),
    ]);
    rows=await read();row=rows[0].results[0] as {data:string;revision:number}|undefined;
  }
  if(!row)throw new ApiError(503,'工作区初始化失败，请重试。');
  const header=JSON.parse(row.data);const state:Workspace=header.storage==='chunked-v1'?decodeSnapshot(rows[1].results.map(r=>String((r as {data:string}).data))):header;
  if(header.storage==='chunked-v1'&&rows[1].results.length!==header.parts)throw new ApiError(503,'工作区数据不完整，请联系管理员。');
  let me;try{me=authorize(state,identity);}catch(e){throw new ApiError(403,(e as Error).message);}
  return {state,revision:row.revision,me};
}
export async function saveWorkspace(state:Workspace,revision:number) {
  if(!Number.isSafeInteger(revision)||revision<1)throw new ApiError(400,'工作区版本号无效');
  const {parts}=encodeSnapshot(state);const token=crypto.randomUUID();const head=JSON.stringify({storage:'chunked-v1',token,parts:parts.length});
  const results=await env.DB!.batch([
    env.DB!.prepare('UPDATE workspaces SET data = ?, revision = revision + 1 WHERE id = ? AND revision = ?').bind(head,'main',revision),
    ...parts.map((part,index)=>env.DB!.prepare('INSERT INTO workspace_chunks (workspace_id,token,part,data) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM workspaces WHERE id = ? AND data = ?)').bind('main',token,index,part,'main',head)),
    env.DB!.prepare('DELETE FROM workspace_chunks WHERE workspace_id = ? AND token <> ? AND EXISTS (SELECT 1 FROM workspaces WHERE id = ? AND data = ?)').bind('main',token,'main',head),
  ]);
  if(results[0].meta.changes!==1)throw new ApiError(409,'其他成员刚刚更新了工作区。你的输入已保留，请刷新数据后重试。');
  return revision+1;
}
export const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export const apiError=(e:unknown)=>{if(e instanceof ApiError)return json({error:e.message},e.status);const message=e instanceof Error?e.message:'请求失败';if(/D1_|SQLITE|no such table/i.test(message)){console.error('Workspace database unavailable');return json({error:'数据库尚未就绪，请联系管理员完成初始化。'},503);}return json({error:message},400);};
export function sameOrigin(request:Request) {const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)throw new ApiError(403,'请求来源不匹配');}
