import {useCallback,useEffect,useMemo,useRef,useState,type KeyboardEvent as ReactKeyboardEvent} from "react";
import {Link} from "react-router-dom";
import {RC31_ROUTE_IDS,NATIVE_PREVIEW_PATHS,destinationFor,type RC31RouteId} from "../features/rc32/route-registry";
import {PIN_KEY,RECENT_KEY,MAX_PINS,readRoutes,writeRoutes,nextRecent,nextPins} from "../features/rc32/quickPrefs";

export const RC31_LABELS:Record<RC31RouteId,string>={
 home:"Home","start-here":"Start Here",chat:"Ask Zakaria AI","daily-deen":"Daily Deen",
 "quran-references":"Qur'an References","hadith-guide":"Hadith Guide",duas:"Duas",surah:"Surah",
 explore:"Explore","learning-goals":"Student Study Hub",activities:"Dawah & Tabligh",
 "source-review":"Source Review","deen-tools":"Deen Tools",salah:"Salah",jamaat:"Jamaat and prayer sources",
 updates:"Community Updates",visitor:"Visitor",scholar:"Ask a Scholar",journey:"Your Journey",
 notebook:"Notebook",account:"Account","how-it-works":"How It Works",help:"Help & Privacy",about:"About"
};
/** Preview destinations are NOT complete RC31 route migration. */
export const RC31_PREVIEW_PATHS=NATIVE_PREVIEW_PATHS;
const ALIASES:Partial<Record<RC31RouteId,string>>={
 "learning-goals":"hifz naazirah tajweed alimiyyah sanatayn arabic revision student",
 activities:"tabligh dawah da'wah taleem gasht mashwarah khurooj",
 jamaat:"jamaah namaz prayer times salah jumuah",
 help:"privacy localstorage backup encrypted export",scholar:"fatwa mufti fiqh guidance",
 "quran-references":"ayah verse quran",notebook:"notes saved private",home:"dashboard today"
};
export function findRC31Routes(query:string):RC31RouteId[]{
 const normalize=(value:string)=>value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("en-GB").replace(/[’\u0027]/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
 const tokens=normalize(query.slice(0,100)).split(/\s+/).filter(Boolean);
 return RC31_ROUTE_IDS.filter(id=>{const hay=normalize(id+" "+RC31_LABELS[id]+" "+(ALIASES[id]??""));return tokens.every(token=>hay.includes(token));});
}
function getPrefs(key:string,limit:number){
 try{return readRoutes(window.localStorage,key,limit)}
 catch{return {items:[] as RC31RouteId[],raw:null,blocked:true,error:"Local storage is unavailable."}}
}
export function HomeQuickFind(){
 const [open,setOpen]=useState(false),[term,setTerm]=useState(""),[selected,setSelected]=useState<RC31RouteId|null>(null);
 const [pins,setPins]=useState(()=>getPrefs(PIN_KEY,MAX_PINS));
 const [recent,setRecent]=useState(()=>getPrefs(RECENT_KEY,7));
 const [notice,setNotice]=useState("");
 const trigger=useRef<HTMLButtonElement>(null),dialog=useRef<HTMLElement>(null),input=useRef<HTMLInputElement>(null),wasOpen=useRef(false);
 const matches=useMemo(()=>findRC31Routes(term),[term]);
 const close=useCallback(()=>{setOpen(false);setTerm("");setSelected(null);},[]);
 useEffect(()=>{
  const onKey=(e:globalThis.KeyboardEvent)=>{
   const target=e.target as HTMLElement|null;
   const editable=!!target?.isContentEditable||["INPUT","TEXTAREA","SELECT"].includes(target?.tagName??"");
   if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){
    e.preventDefault();setOpen(true);input.current?.focus();
   }else if(e.key==="/"&&!editable&&!open&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();setOpen(true);}
   else if(e.key==="Escape"&&open){e.preventDefault();close();}
  };
  document.addEventListener("keydown",onKey);return()=>document.removeEventListener("keydown",onKey);
 },[open,close]);
 useEffect(()=>{
  if(!open){if(wasOpen.current){wasOpen.current=false;trigger.current?.focus();}return;}
  wasOpen.current=true;input.current?.focus();
  const previous=document.body.style.overflow;document.body.style.overflow="hidden";
  return()=>{document.body.style.overflow=previous};
 },[open]);
 useEffect(()=>{
  const onStorage=(e:StorageEvent)=>{
   if(e.key===null||e.key===PIN_KEY)setPins(getPrefs(PIN_KEY,MAX_PINS));
   if(e.key===null||e.key===RECENT_KEY)setRecent(getPrefs(RECENT_KEY,7));
  };
  window.addEventListener("storage",onStorage);return()=>window.removeEventListener("storage",onStorage);
 },[]);
 const update=(key:string,next:RC31RouteId[],state:ReturnType<typeof getPrefs>,setter:typeof setPins)=>{
  if(state.blocked){setNotice(state.error??"Storage cannot be changed.");return;}
  try{
   const raw=writeRoutes(window.localStorage,key,next,state.raw,key===PIN_KEY?MAX_PINS:7);
   setter({items:next,raw,blocked:false,error:null});
   setNotice("Navigation preferences saved on this website only.");
  }catch(e){setNotice(e instanceof Error?e.message:"Save blocked.");}
 };
 const remember=(id:RC31RouteId)=>{
  const next=nextRecent(recent.items,id);
  update(RECENT_KEY,next,recent,setRecent);
 };
 const togglePin=(id:RC31RouteId)=>{
  try{update(PIN_KEY,nextPins(pins.items,id),pins,setPins);}
  catch(e){setNotice(e instanceof Error?e.message:"Pin limit reached.");}
 };
 const trap=(e:ReactKeyboardEvent<HTMLElement>)=>{
  if(e.key!=="Tab")return;
  const nodes=Array.from(dialog.current?.querySelectorAll<HTMLElement>('input,button,a[href],[tabindex]:not([tabindex="-1"])')??[]).filter(node=>!node.matches(":disabled")&&node.getClientRects().length>0);
  const first=nodes[0],last=nodes[nodes.length-1];if(!first||!last)return;
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 };
 const topPinned=term.trim()?[]:pins.items;
 const topRecent=term.trim()?[]:recent.items.filter(id=>!pins.items.includes(id));
 const sorted=useMemo(()=>[...topPinned,...topRecent,...matches.filter(id=>!topPinned.includes(id)&&!topRecent.includes(id))],[topPinned.join(","),topRecent.join(","),matches]);
 return <>
  <button type="button" className="rc32-home-action" ref={trigger} aria-haspopup="dialog" aria-expanded={open} onClick={()=>{setOpen(true);setNotice("");}}>
   Quick Find · 24 routes
  </button>
  {(pins.items.length>0||recent.items.length>0)&&<div className="rc35-saved-navigation">{[{title:"Pinned pages",items:pins.items},{title:"Recent pages",items:recent.items}].map(group=>group.items.length>0&&<details key={group.title}><summary>{group.title} ({group.items.length})</summary><ul>{group.items.map(id=><li key={id}><Link to={destinationFor(id)} onClick={()=>remember(id)}>{RC31_LABELS[id]}</Link></li>)}</ul></details>)}</div>}
  {open&&<div className="rc32-quickfind-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}>
   <section ref={dialog} className="rc32-quickfind-dialog" role="dialog" aria-modal="true"
    aria-labelledby="rc32-quickfind-title" aria-describedby="rc32-quickfind-desc" onKeyDown={trap}>
    <header className="rc32-quickfind-heading"><div>
     <h2 id="rc32-quickfind-title">Find your way around Zakaria AI</h2>
     <p id="rc32-quickfind-desc">The 24 original routes are listed. A preview link is not proof that every old feature has migrated.</p>
    </div><button type="button" onClick={close} aria-label="Close Quick Find">Close</button></header>
    <label htmlFor="rc32-quickfind-search">Search original destinations</label>
    <input id="rc32-quickfind-search" ref={input} type="search" autoComplete="off" value={term} maxLength={80}
     onChange={e=>{setTerm(e.target.value);setSelected(null)}}/>
    <p role="status">{matches.length} matching original routes. {pins.items.length} pinned, {recent.items.length} recent.</p>
    <button type="button" className="rc32-quick-clear" onClick={()=>update(RECENT_KEY,[],recent,setRecent)}>Clear recent</button>
    <ul className="rc32-quickfind-results">{sorted.map(id=><li key={id}>
      <div className="rc32-quick-result">
       {RC31_PREVIEW_PATHS[id]
        ?<Link to={RC31_PREVIEW_PATHS[id]??"/"} onClick={()=>{remember(id);close();}}>
           <strong>{RC31_LABELS[id]}</strong>
           <small>{id==="home"?"Native Home candidate":"Limited preview, not full RC31 parity"}</small>
          </Link>
        :<button type="button" onClick={()=>setSelected(id)}>
          <strong>{RC31_LABELS[id]}</strong>
          <small>Open preserved RC31 options</small>
         </button>}
       <button type="button" className="rc32-quick-pin" aria-pressed={pins.items.includes(id)}
        aria-label={(pins.items.includes(id)?"Unpin ":"Pin ")+RC31_LABELS[id]} onClick={()=>togglePin(id)}>
        {pins.items.includes(id)?"★":"☆"}
       </button>
      </div>
     </li>)}</ul>
     {selected&&<div className="rc32-warning"><p role="status">{RC31_LABELS[selected]} remains in the preserved RC31 standalone app. No automatic data migration is available here.</p><Link to={"/legacy-fallback?route="+selected} onClick={()=>{remember(selected);close();}}>Open verified-file fallback for {RC31_LABELS[selected]}</Link></div>}
     {notice&&<p role="status" className="rc32-warning">{notice}</p>}
     {(pins.blocked||recent.blocked)&&<p role="alert">Unreadable preference data was not replaced. Use this browser’s data recovery tools.</p>}
   </section>
  </div>}
 </>;
}
