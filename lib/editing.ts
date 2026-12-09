import type {Action} from './model.ts';
const FIELDS:Record<string,string[]>={item:['id','kind','title','description','projectId','assigneeId','discipline','status','priority','dueDate','requirementId','acceptance','blockedReason','url'],doc:['id','title','category','content','projectId'],project:['id','name','description','ownerId','dueDate','color'],test:['id','title','projectId','requirementId','assigneeId','steps','expected','result'],member:['id','name','email','role','discipline'],release:['id','name','description','projectId','date','itemIds','testIds']};
export function hasUnsavedChanges(type:string,base:any,draft:any){const fields=FIELDS[type];if(!fields)throw new Error('不支持的编辑类型');return fields.some(key=>JSON.stringify(base[key])!==JSON.stringify(draft[key]));}
export function planEditorSave(type:string,value:any,base:any,comment:string):{action?:Action;error?:string}{if(comment.trim())return {error:'评论尚未发表，请先发表评论，或清空评论后再保存工作项。'};return {action:buildSaveAction(type,value,base)};}
function fingerprint(value:unknown){const json=JSON.stringify(value)??'undefined';let a=2166136261,b=5381;for(let i=0;i<json.length;i++){a=Math.imul(a^json.charCodeAt(i),16777619);b=Math.imul(b,33)^json.charCodeAt(i);}return `${json.length}:${a>>>0}:${b>>>0}`;}
export function mergeRecord(base:Record<string,unknown>,current:Record<string,unknown>,incoming:Record<string,unknown>){
  const hashes=base.__fingerprints as Record<string,string>|undefined;const output={...current};
  for(const [key,value] of Object.entries(incoming)){
    const before=hashes?.[key]??fingerprint(base[key]);const draft=fingerprint(value);const live=fingerprint(current[key]);
    if(draft===before)continue;
    if(live!==before&&live!==draft)throw new Error(`同一字段「${({title:'标题',content:'正文',status:'状态',assigneeId:'负责人'} as Record<string,string>)[key]??key}」已被其他成员修改。输入仍保留，请复制当前修改后关闭并重新打开最新记录。`);
    output[key]=value;
  }
  return output;
}
export function buildSaveAction(type:string,value:any,base:any):Action{
  const fields=FIELDS[type];if(!fields)throw new Error('不支持的编辑类型');
  const incoming=Object.fromEntries(fields.map(key=>[key,value[key]]));
  const hashes=Object.fromEntries(fields.map(key=>[key,fingerprint(base[key])]));
  return {type:`${type}.save`,[type]:incoming,base:{__fingerprints:hashes}};
}
