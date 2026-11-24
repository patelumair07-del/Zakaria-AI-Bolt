export const NOTEBOOK_KEY="zakaria-ai.study-notebook.v1";
export type NotebookItem={id:string;title:string;answer:string;addedAt:number;checkedByUser:boolean;sourceReference?:string;source?:unknown};
export type NotebookState={items:NotebookItem[];raw:string|null;blocked:boolean};
type Store=Pick<Storage,"getItem"|"setItem"|"removeItem">;
function object(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==="object"&&!Array.isArray(v)}
function text(v:unknown,max:number):v is string{return typeof v==="string"&&v.trim().length>0&&v.length<=max}
function validItem(v:unknown):v is NotebookItem{
 return object(v)&&text(v.id,100)&&text(v.title,120)&&text(v.answer,2500)&&typeof v.addedAt==="number"&&Number.isFinite(v.addedAt)&&v.addedAt>0&&v.addedAt<=8640000000000000&&typeof v.checkedByUser==="boolean"&&(v.sourceReference===undefined||typeof v.sourceReference==="string"&&v.sourceReference.length<=250);
}
export function parseNotebook(raw:string|null):NotebookItem[]{
 if(raw===null)return [];
 if(raw.length>120000)throw Error("Notebook size limit exceeded.");
 const v:unknown=JSON.parse(raw);
 if(!object(v)||v.version!==1||!Array.isArray(v.items)||v.items.length>30||!v.items.every(validItem)||new Set(v.items.map(i=>i.id)).size!==v.items.length)throw Error("Original notebook cannot be safely read.");
 return v.items;
}
export function readNotebook(store:Pick<Store,"getItem">):NotebookState{
 try{const raw=store.getItem(NOTEBOOK_KEY);return {items:parseNotebook(raw),raw,blocked:false}}
 catch{return {items:[],raw:null,blocked:true}}
}
export function newNote(id:string,title:string,answer:string,reference:string,now:number):NotebookItem{
 const item={id,title:title.trim(),answer:answer.trim(),addedAt:now,checkedByUser:false,...(reference.trim()?{sourceReference:reference.trim()}:{})};
 if(!validItem(item))throw Error("Enter a title and note within the supported limits.");
 return item;
}
export function saveNotebook(store:Store,expected:string|null,items:NotebookItem[]){
 if(expected!==null){parseNotebook(expected);const old=JSON.parse(expected);if(Object.keys(old).length!==2||!Object.prototype.hasOwnProperty.call(old,"version")||!Object.prototype.hasOwnProperty.call(old,"items"))throw Error("Unsupported notebook fields; no changes saved.")}
 const next=JSON.stringify({version:1,items});parseNotebook(next);
 if(store.getItem(NOTEBOOK_KEY)!==expected)throw Error("Notebook changed in another tab; reload before saving.");
 try{store.setItem(NOTEBOOK_KEY,next);if(store.getItem(NOTEBOOK_KEY)!==next)throw Error();return next}
 catch{
  let restored=false;try{if(store.getItem(NOTEBOOK_KEY)===next){if(expected===null)store.removeItem(NOTEBOOK_KEY);else store.setItem(NOTEBOOK_KEY,expected)}restored=store.getItem(NOTEBOOK_KEY)===expected}catch{}
  throw Error(restored?"Notebook save failed; original data restored.":"Notebook save failed; recovery could not be confirmed.");
 }
}
export function searchNotebook(items:NotebookItem[],query:string,unchecked:boolean){
 const q=query.trim().toLocaleLowerCase("en-GB").slice(0,100);
 return items.filter(n=>(!unchecked||!n.checkedByUser)&&[n.title,n.answer,n.sourceReference??""].some(v=>v.toLocaleLowerCase("en-GB").includes(q)));
}

/** Plaintext archive parser and missing-only merge; no overwrite or account transfer. */
export function parseNotebookBackup(raw:string):NotebookItem[]{
 if(raw.length>180000)throw Error("Notebook archive exceeds size limit.");
 const v:unknown=JSON.parse(raw);
 if(!object(v)||Object.keys(v).length!==4||v.format!=="zakaria-ai.study-notebook.backup"||v.version!==1||typeof v.exportedAt!=="number"||!Number.isSafeInteger(v.exportedAt)||v.exportedAt<1||v.exportedAt>8640000000000000)throw Error("Unsupported notebook archive.");
 return parseNotebook(JSON.stringify({version:v.version,items:v.items}));
}
export function mergeMissingNotes(current:NotebookItem[],incoming:NotebookItem[]){
 const ids=new Set(current.map(n=>n.id));
 const added=incoming.filter(n=>!ids.has(n.id));
 const result=[...current,...added];
 parseNotebook(JSON.stringify({version:1,items:result}));
 return {items:result,added:added.length,skipped:incoming.length-added.length};
}
