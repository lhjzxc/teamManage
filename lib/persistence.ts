import type {Workspace} from './model.ts';
export function encodeSnapshot(state:Workspace){
  const serialized=JSON.stringify(state);if(serialized.length>16000000)throw new Error('工作区已达首版容量上限，请导出备份并归档历史项目。');
  const parts:string[]=[];let offset=0;
  while(offset<serialized.length){
    let end=Math.min(offset+128000,serialized.length);
    const before=serialized.charCodeAt(end-1),after=serialized.charCodeAt(end);
    if(end<serialized.length&&before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff)end--;
    parts.push(serialized.slice(offset,end));offset=end;
  }
  return {parts};
}
export function decodeSnapshot(parts:string[]):Workspace{return JSON.parse(parts.join(''));}
