import {currentIdentity,loadWorkspace,saveWorkspace,json,apiError,sameOrigin,ApiError} from '../../../lib/server';
import {applyAction} from '../../../lib/domain';
export const dynamic='force-dynamic';
export async function GET(){try{return json(await loadWorkspace(await currentIdentity()));}catch(e){return apiError(e);}}
export async function POST(request:Request){try{
  sameOrigin(request);const identity=await currentIdentity();
  const raw=await request.text();if(raw.length>350000)throw new ApiError(413,'提交内容过大');
  const {action,revision}=JSON.parse(raw);const current=await loadWorkspace(identity);
  if(revision!==current.revision)throw new ApiError(409,'其他成员更新了工作区。输入已保留，请刷新数据后重试。');
  const state=applyAction(current.state,action,identity);const next=await saveWorkspace(state,revision);
  return json({state,revision:next,me:state.members.find(m=>m.id===current.me.id)});
}catch(e){return apiError(e);}}
