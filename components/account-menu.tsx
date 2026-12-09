'use client';
import {useEffect,useRef,useState} from 'react';
import {ChevronDown,CheckCheck,Settings,LogOut} from 'lucide-react';
import type {Member} from '../lib/model';
import {chatGPTSignOutPath} from '../lib/auth-paths';
import {Avatar} from './ui';
export default function AccountMenu({me,onNavigate}:{me:Member;onNavigate:(page:string)=>void}){
  const [open,setOpen]=useState(false);const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(!open)return;const pointer=(event:PointerEvent)=>{if(!ref.current?.contains(event.target as Node))setOpen(false);};const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);ref.current?.querySelector('button')?.focus();}};document.addEventListener('pointerdown',pointer);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',pointer);document.removeEventListener('keydown',key);};},[open]);
  const navigate=(page:string)=>{setOpen(false);onNavigate(page);};
  return <div className="account-control" ref={ref}><button className="account-trigger" aria-label="账号菜单" aria-expanded={open} aria-controls="account-options" onClick={()=>setOpen(!open)}><Avatar member={me} size={31}/><span>{me.name}</span><ChevronDown size={14}/></button>{open&&<nav id="account-options" className="account-menu" aria-label="账号操作"><div><strong>{me.name}</strong><span>{me.email}</span><small>{me.role==='admin'?'工作区管理员':me.role==='viewer'?'只读成员':'团队成员'}</small></div><button onClick={()=>navigate('my')}><CheckCheck size={16}/>我的工作</button><button onClick={()=>navigate('settings')}><Settings size={16}/>工作区设置</button><a href={chatGPTSignOutPath()} target="_top"><LogOut size={16}/>退出登录</a></nav>}</div>;
}
