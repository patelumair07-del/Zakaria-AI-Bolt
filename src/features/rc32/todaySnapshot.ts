/** Read-only RC31/RC32 compatible study snapshot. Never mutates localStorage. */
export interface StorageReader { getItem(key:string):string|null }
export interface SavedCourse { id:string; label:string; completed:number; total:3; plannedMinutes:number; nextTask:string }
export interface TodaySnapshot { available:boolean; courses:SavedCourse[]; dawah:{completed:number;total:18}|null; invalidKeys:string[]; completed:number; total:number }
const definitions: Record<string,readonly [string,string,string,string]> = {
 hifz:['Hifz','Sabaq — new portion','Sabqi — recent revision','Manzil — older revision'],
 alim:['Alimiyyah','Review assigned lesson','Revise grammar or terminology','Prepare teacher question'],
 sanatayn:['Sanatayn','Review assigned topic','Check assigned reference','Prepare teacher question'],
 naazirah:['Naazirah / Tajweed','Practise teacher-assigned portion','Review teacher feedback','Prepare recitation question'],
 arabic:['Arabic foundations','Revise vocabulary','Practice grammar','Review assigned exercise']
};
const minutes=new Set([5,10,15,20,25,30,45,60]);
const dawahAreas=['qualities','taleem','mashwarah','gasht','khurooj','sharing'];
export function readTodaySnapshot(storage:StorageReader):TodaySnapshot {
 const snapshot:TodaySnapshot={available:true,courses:[],dawah:null,invalidKeys:[],completed:0,total:0};
 try {storage.getItem('zakaria_dawah_prep_v1')}catch{snapshot.available=false;return snapshot}
 for(const [id,meta] of Object.entries(definitions)){
  const key='zakaria_revision_session_v1_'+id;
  try {
   const raw=storage.getItem(key);
   if(raw===null)continue;
   if(raw.length>1024)throw Error('oversized');
   const value=JSON.parse(raw) as Record<string,unknown>;
   if(!value||value.version!==1||!Array.isArray(value.done)||value.done.length!==3||!value.done.every(x=>typeof x==='boolean')||!Array.isArray(value.mins)||value.mins.length!==3||!value.mins.every(x=>typeof x==='number'&&minutes.has(x)))throw Error('invalid');
   const flags=value.done as boolean[],durations=value.mins as number[],completed=flags.filter(Boolean).length;
   const next=flags.findIndex(done=>!done);
   snapshot.courses.push({id,label:meta[0],completed,total:3,plannedMinutes:durations.reduce((a,b)=>a+b,0),nextTask:next===-1?'All saved session tasks checked':meta[next+1]});
   snapshot.completed+=completed;snapshot.total+=3;
  }catch{snapshot.invalidKeys.push(key)}
 }
 try{
  const raw=storage.getItem('zakaria_dawah_prep_v1');
  if(raw!==null){
   if(raw.length>2048)throw Error('oversized');
   const item=JSON.parse(raw) as {version?:unknown;areas?:Record<string,unknown>};
   if(item?.version!==1||!item.areas||typeof item.areas!=='object'||Array.isArray(item.areas)||Object.keys(item.areas).length!==6)throw Error('invalid');
   const rows=dawahAreas.map(k=>item.areas?.[k]);
   if(!rows.every(v=>Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='boolean')))throw Error('invalid');
   snapshot.dawah={completed:rows.flat().filter(Boolean).length,total:18};
  }
 }catch{snapshot.invalidKeys.push('zakaria_dawah_prep_v1')}
 return snapshot;
}
