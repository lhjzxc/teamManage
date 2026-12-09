const RESERVED_PATHS=new Set(['/signin-with-chatgpt','/signout-with-chatgpt','/callback']);
export function safeRelativeReturnPath(value:string){
  if(!value.startsWith('/')||value.startsWith('//'))return '/';
  try{const url=new URL(value,'https://app.local');if(url.origin!=='https://app.local'||RESERVED_PATHS.has(url.pathname))return '/';return `${url.pathname}${url.search}${url.hash}`;}catch{return '/';}
}
export function chatGPTSignInPath(returnTo='/'){return `/signin-with-chatgpt?return_to=${encodeURIComponent(safeRelativeReturnPath(returnTo))}`;}
export function chatGPTSignOutPath(returnTo='/login?logged_out=1'){return `/signout-with-chatgpt?return_to=${encodeURIComponent(safeRelativeReturnPath(returnTo))}`;}
export function loginPagePath(returnTo='/'){const safe=safeRelativeReturnPath(returnTo);return safe==='/'||new URL(safe,'https://app.local').pathname==='/login'?'/login':`/login?return_to=${encodeURIComponent(safe)}`;}
