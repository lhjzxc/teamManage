import {requireChatGPTUser,chatGPTSignOutPath} from './chatgpt-auth';
import {loadWorkspace} from '../lib/server';
import Workbench from '../components/workbench';
import {ApiError} from '../lib/server';
export const dynamic='force-dynamic';
export default async function Home(){
  const user=await requireChatGPTUser('/');
  try{
    const data=await loadWorkspace({userId:user.userId,email:user.email,name:user.fullName??user.email.split('@')[0]});
    return <Workbench initial={data}/>;
  }catch(e){const message=e instanceof ApiError?e.message:'暂时无法载入工作区，请稍后重试。';return <main className="access-page"><div className="brand-mark">同</div><h1>{e instanceof ApiError&&e.status===403?'暂时无法进入工作区':'工作区暂时不可用'}</h1><p role="alert">{message}</p><p className="access-account">当前登录账号：{user.email}</p><div className="access-actions"><a className="btn btn-primary" href="/">重新加载</a><a className="btn" href={chatGPTSignOutPath()} target="_top">退出并切换账号</a></div><a href="/login">返回登录页</a></main>;}
}
