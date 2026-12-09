'use client';
import {useEffect,useRef} from 'react';
import {X,ChevronDown} from 'lucide-react';
import type {Member,Status} from '../lib/model';
import {STATUS} from '../lib/model';
export function Avatar({member,size=30}:{member?:Member;size?:number}){return <span className="avatar" title={member?.name??'未分配'} style={{width:size,height:size,background:member?`${member.color}20`:'#edf0f3',color:member?.color??'#7b8594'}}>{member?.name.slice(-2)??'—'}</span>;}
export function Badge({status}:{status:Status}){return <span className={`badge status-${status}`}><span/>{STATUS[status]}</span>;}
export function Progress({value,color}:{value:number;color?:string}){return <span className="progress-track"><span style={{width:`${value}%`,background:color}}/></span>;}
export function Select({children,...props}:React.SelectHTMLAttributes<HTMLSelectElement>){return <span className="select-wrap"><select {...props}>{children}</select><ChevronDown size={14}/></span>;}
export function Empty({title='这里还没有内容',description='添加第一条记录，开始团队协作。',children}:{title?:string;description?:string;children?:React.ReactNode}){return <div className="empty"><div className="empty-symbol">＋</div><h3>{title}</h3><p>{description}</p>{children}</div>;}
export function Modal({title,children,onClose,wide=false}:{title:string;children:React.ReactNode;onClose:()=>void;wide?:boolean}){
  const ref=useRef<HTMLDivElement>(null);const closeRef=useRef(onClose);closeRef.current=onClose;
  useEffect(()=>{const previous=document.activeElement as HTMLElement;const old=document.body.style.overflow;document.body.style.overflow='hidden';ref.current?.focus();const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')closeRef.current();if(e.key==='Tab'){const all=ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]');if(!all?.length)return;const first=all[0],last=all[all.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};document.addEventListener('keydown',onKey);return()=>{document.body.style.overflow=old;document.removeEventListener('keydown',onKey);previous?.focus();};},[]);
  return <div className="modal-scrim" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`modal ${wide?'modal-wide':''}`}><header><h2>{title}</h2><button className="icon-btn" aria-label="关闭窗口" onClick={onClose}><X size={20}/></button></header>{children}</div></div>;
}
export function Field({label,children,full=false}:{label:string;children:React.ReactNode;full?:boolean}){return <label className={`field ${full?'field-full':''}`}><span>{label}</span>{children}</label>;}
export function relativeTime(at:string){const mins=Math.max(0,Math.floor((Date.now()-new Date(at).getTime())/60000));return mins<1?'刚刚':mins<60?`${mins} 分钟前`:mins<1440?`${Math.floor(mins/60)} 小时前`:`${Math.floor(mins/1440)} 天前`;}
export const shortDate=(date:string)=>date?new Date(`${date.slice(0,10)}T12:00:00`).toLocaleDateString('zh-CN',{month:'2-digit',day:'2-digit'}):'未设置';
