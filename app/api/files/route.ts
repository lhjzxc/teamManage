import {env} from 'cloudflare:workers';
import {currentIdentity,loadWorkspace,saveWorkspace,json,apiError,sameOrigin,ApiError} from '../../../lib/server';
import {authorize} from '../../../lib/domain';
import {uid} from '../../../lib/model';
export async function POST(request:Request){try{
  sameOrigin(request);const identity=await currentIdentity();const {state,revision}=await loadWorkspace(identity);const me=authorize(state,identity,true);
  if(!env.BUCKET)throw new ApiError(503,'附件存储尚未连接');
  if(Number(request.headers.get('content-length'))>11*1024*1024)throw new ApiError(413,'单个附件不能超过 10 MB');
  const form=await request.formData();const file=form.get('file');const targetId=String(form.get('targetId')??'');
  if(!(file instanceof File)||!file.size||file.size>10*1024*1024)throw new ApiError(400,'请选择不超过 10 MB 的非空文件');
  if(![...state.items,...state.docs].some(x=>x.id===targetId))throw new ApiError(404,'关联内容不存在，请先保存');
  if(state.attachments.length>=500)throw new ApiError(400,'附件数量已达首版上限 500 个');
  const id=uid();const name=file.name.replace(/[\r\n\x00-\x1f]/g,'').slice(0,200)||'附件';
  await env.BUCKET.put(`attachments/${id}`,await file.arrayBuffer(),{httpMetadata:{contentType:'application/octet-stream'}});
  state.attachments.push({id,name,size:file.size,targetId,uploadedAt:new Date().toISOString(),author:me.name});
  state.activities.unshift({id:uid(),actor:me.name,text:`上传了附件「${name}」`,at:new Date().toISOString(),targetId});
  try{await saveWorkspace(state,revision);}catch(e){await env.BUCKET.delete(`attachments/${id}`);throw e;}
  return json({state,revision:revision+1,me});
}catch(e){return apiError(e);}}
