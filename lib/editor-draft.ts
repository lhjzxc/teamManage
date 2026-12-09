import {buildSaveAction} from './editing.ts';
export type DraftEditorType='item'|'project'|'doc'|'test'|'member'|'release';
export type StoredEditorDraft={type:DraftEditorType;base:Record<string,any>;draft:Record<string,any>;comment:string;memberId:string;createdAt:number};
export const EDITOR_DRAFT_KEY='tongpin.pending-editor.v1';
export function createEditorDraft(type:DraftEditorType,base:any,draft:any,comment:string,memberId:string,createdAt=Date.now()):StoredEditorDraft{
  const select=(record:any)=>(buildSaveAction(type,record,record) as any)[type];
  return {type,base:select(base),draft:select(draft),comment,memberId,createdAt};
}
export function readEditorDraft(raw:string,memberId:string,now=Date.now()):StoredEditorDraft|null{
  if(raw.length>1000000)return null;
  try{const value=JSON.parse(raw) as StoredEditorDraft;
    if(!['item','project','doc','test','member','release'].includes(value.type)||value.memberId!==memberId||!Number.isFinite(value.createdAt)||value.createdAt>now+60000||now-value.createdAt>24*60*60*1000||!value.base||!value.draft||typeof value.base.id!=='string'||value.base.id!==value.draft.id||typeof value.comment!=='string')return null;
    return createEditorDraft(value.type,value.base,value.draft,value.comment,memberId,value.createdAt);
  }catch{return null;}
}
