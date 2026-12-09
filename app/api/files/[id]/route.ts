import {env} from 'cloudflare:workers';
import {currentIdentity,loadWorkspace,apiError,ApiError} from '../../../../lib/server';
export async function GET(_request:Request,context:{params:Promise<{id:string}>}){try{
  const {state}=await loadWorkspace(await currentIdentity());const {id}=await context.params;const file=state.attachments.find(f=>f.id===id);
  if(!file)throw new ApiError(404,'附件不存在');const object=await env.BUCKET?.get(`attachments/${id}`);if(!object)throw new ApiError(404,'附件内容不存在');
  return new Response(object.body,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename="download"; filename*=UTF-8''${encodeURIComponent(file.name)}`,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'}});
}catch(e){return apiError(e);}}
