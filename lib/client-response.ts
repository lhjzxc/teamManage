export class ApiResponseError extends Error {status:number;constructor(status:number,message:string){super(message);this.status=status;}}
export async function readApiResponse<T>(response:Response):Promise<T>{
  let body:unknown;try{body=await response.json();}catch{body=null;}
  if(!response.ok){
    const fallback=response.status===401?'登录已失效，请重新登录。':response.status===403?'当前账号没有此操作权限，请联系工作区管理员。':`请求未完成（HTTP ${response.status}），请稍后重试。`;
    const message=body&&typeof body==='object'&&'error' in body&&typeof body.error==='string'?body.error:fallback;
    throw new ApiResponseError(response.status,message);
  }
  if(!body||typeof body!=='object')throw new ApiResponseError(response.status,'服务器返回了无法识别的内容，请稍后重试。');
  return body as T;
}
