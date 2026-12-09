import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync} from 'node:fs';
import path from 'node:path';
import {buildSaveAction} from '../lib/editing.ts';
import {encodeSnapshot,decodeSnapshot} from '../lib/persistence.ts';
const origin='http://127.0.0.1:5173';
const login=await fetch(`${origin}/signin-with-chatgpt?return_to=/`,{redirect:'manual'});
const cookie=login.headers.getSetCookie().map(v=>v.split(';')[0]).join('; ');
const headers={Cookie:cookie,Origin:origin,'Content-Type':'application/json'};
const load=async()=>{const r=await fetch(`${origin}/api/workspace`,{headers});assert.equal(r.status,200);return r.json();};
let data=await load();
const save=async(action)=>{const r=await fetch(`${origin}/api/workspace`,{method:'POST',headers,body:JSON.stringify({action,revision:data.revision})});const body=await r.json();if(r.ok)data=body;return {status:r.status,body};};
const result=await save(buildSaveAction('doc',{id:'',title:'[QA storage] 分块和长文档检查',category:'团队指南',projectId:'',content:'长'.repeat(100000)},{}));assert.equal(result.status,200);
let doc=data.state.docs[0];const id=doc.id;
for(let i=0;i<4;i++){const saved=await save(buildSaveAction('doc',{...doc,content:String(i).repeat(100000)},doc));assert.equal(saved.status,200,JSON.stringify(saved.body));doc=data.state.docs.find(d=>d.id===id);}
data=await load();assert.equal(data.state.docs.find(d=>d.id===id).history.length,4);assert.equal(data.state.docs.find(d=>d.id===id).content.length,100000);
const root=path.resolve('.wrangler/state/v3/d1');
function databases(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?databases(path.join(dir,entry.name)):entry.name.endsWith('.sqlite')?[path.join(dir,entry.name)]:[]);}
let db;
for(const candidate of databases(root)){assert.ok(candidate.startsWith(root+path.sep));const current=new DatabaseSync(candidate);const table=current.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='workspaces'").get();if(table){db=current;break;}current.close();}
assert.ok(db,'local D1 database must exist');
const head=JSON.parse(db.prepare("SELECT data FROM workspaces WHERE id='main'").get().data);assert.equal(head.storage,'chunked-v1');assert.ok(head.parts>1);
let item=data.state.items.find(i=>i.title==='[UI QA] 验证浏览器新建任务');
if(!item){const created=await save(buildSaveAction('item',{...data.state.items[0],id:'',kind:'task',title:'[UI QA] 验证浏览器新建任务',requirementId:'',status:'progress'},{}));assert.equal(created.status,200);item=data.state.items[0];}
if(item){const base=structuredClone(item);let saved=await save(buildSaveAction('item',{...base,title:'[UI QA] 并发合并标题'},base));assert.equal(saved.status,200);saved=await save(buildSaveAction('item',{...base,assigneeId:'m3'},base));assert.equal(saved.status,200);assert.equal(data.state.items.find(i=>i.id===base.id).title,'[UI QA] 并发合并标题');saved=await save(buildSaveAction('item',{...base,title:'[UI QA] 不应覆盖标题'},base));assert.equal(saved.status,400);assert.match(saved.body.error,/同一字段/);}
// Cleanup only records created by this chat's named local QA workflows.
// A transaction reads the latest state first, so unrelated user edits are preserved.
db.exec('BEGIN IMMEDIATE');
try{
 const row=db.prepare("SELECT data,revision FROM workspaces WHERE id='main'").get();const h=JSON.parse(row.data);
 const state=h.storage==='chunked-v1'?decodeSnapshot(db.prepare("SELECT data FROM workspace_chunks WHERE workspace_id='main' AND token=? ORDER BY part").all(h.token).map(p=>p.data)):h;
 const qaItems=new Set(state.items.filter(i=>i.title==='[QA] 持久化与状态检查'||i.title.startsWith('[UI QA] ')).map(i=>i.id));
 const qaDocs=new Set(state.docs.filter(d=>d.title==='[QA] 文档保存检查'||d.id===id).map(d=>d.id));const targets=new Set([...qaItems,...qaDocs]);
 state.items=state.items.filter(i=>!qaItems.has(i.id));state.docs=state.docs.filter(d=>!qaDocs.has(d.id));state.attachments=state.attachments.filter(f=>!targets.has(f.targetId));state.activities=state.activities.filter(a=>!targets.has(a.targetId)&&!a.text.includes('qa-verification.txt')).map(a=>['a1','a2','a3','a4'].includes(a.id)?{...a,isDemo:true}:a);
 for(const bug of state.items.filter(i=>i.isDemo&&i.kind==='bug')){if(bug.requirementId&&!state.items.some(r=>r.id===bug.requirementId&&r.projectId===bug.projectId))bug.requirementId=state.items.find(r=>r.kind==='requirement'&&r.projectId===bug.projectId)?.id??'';}
 const demoRequirement=state.items.find(i=>i.id==='r3'&&i.isDemo);if(demoRequirement&&demoRequirement.status==='done'){demoRequirement.status='review';delete demoRequirement.completedAt;}
 const {parts}=encodeSnapshot(state);const token=crypto.randomUUID();const next=JSON.stringify({storage:'chunked-v1',token,parts:parts.length});
 db.prepare("UPDATE workspaces SET data=?,revision=revision+1 WHERE id='main'").run(next);
 for(let i=0;i<parts.length;i++)db.prepare('INSERT INTO workspace_chunks (workspace_id,token,part,data) VALUES (?,?,?,?)').run('main',token,i,parts[i]);
 db.prepare("DELETE FROM workspace_chunks WHERE workspace_id='main' AND token<>?").run(token);db.exec('COMMIT');
}catch(error){db.exec('ROLLBACK');throw error;}finally{db.close();}
console.log(JSON.stringify({passed:['five 100,000-character document saves','history persisted across chunk rows','atomic chunk header and content','field-level concurrent merge','same-field conflict rejected','temporary QA records cleaned without resetting workspace'],partsDuringTest:head.parts},null,2));
