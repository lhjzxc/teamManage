import type {Workspace,WorkItem,Status} from './model.ts';
export function compatibleWorkView(page:string,view:string){return view==='tracking'&&page!=='tasks'?'list':view;}
export function boardStatuses(items:WorkItem[]):Status[]{return ['todo','progress','blocked','review',...(items.some(i=>i.kind==='bug')?['resolved' as const]:[]),'done',...(items.some(i=>i.status==='cancelled')?['cancelled' as const]:[])];}
export function trackedRequirements(state:Workspace,items:WorkItem[]){const ids=new Set(items.map(i=>i.kind==='requirement'?i.id:i.requirementId).filter(Boolean));return state.items.filter(i=>i.kind==='requirement'&&ids.has(i.id));}
