import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { RC31_ROUTE_IDS, type RC31RouteId } from "../features/rc32/route-registry";

export const RC31_LABELS: Record<RC31RouteId, string> = {
  home:"Home", "start-here":"Start Here",chat:"Ask Zakaria AI","daily-deen":"Daily Deen",
  "quran-references":"Qur'an References","hadith-guide":"Hadith Guide",duas:"Duas",surah:"Surah",
  explore:"Explore","learning-goals":"Student Study Hub",activities:"Dawah & Tabligh",
  "source-review":"Source Review","deen-tools":"Deen Tools",salah:"Salah",jamaat:"Jamaat and prayer sources",
  updates:"Community Updates",visitor:"Visitor",scholar:"Ask a Scholar",journey:"Your Journey",
  notebook:"Notebook",account:"Account","how-it-works":"How It Works",help:"Help & Privacy",about:"About"
};
/** Preview links are NOT RC31 route parity. */
export const RC31_PREVIEW_PATHS: Partial<Record<RC31RouteId,string>> = {
  home:"/",chat:"/ask",explore:"/explore",about:"/about"
};
const ALIASES: Partial<Record<RC31RouteId,string>> = {
  "learning-goals":"hifz naazirah tajweed alimiyyah sanatayn arabic revision student",
  activities:"tabligh dawah da'wah taleem gasht mashwarah khurooj",
  jamaat:"jamaah namaz prayer times salah jumuah",help:"privacy localstorage backup encrypted export",
  scholar:"fatwa mufti fiqh guidance","quran-references":"ayah verse quran",
  notebook:"notes saved private",home:"dashboard today",
};
export function findRC31Routes(query:string): RC31RouteId[] {
  const q=query.toLocaleLowerCase("en-GB").trim();
  return RC31_ROUTE_IDS.filter(id=>!q ||
    (id+" "+RC31_LABELS[id]+" "+(ALIASES[id]??"")).toLocaleLowerCase("en-GB").includes(q));
}
export function HomeQuickFind(){
  const [open,setOpen]=useState(false);
  const [term,setTerm]=useState("");
  const [selected,setSelected]=useState<RC31RouteId|null>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const dialog=useRef<HTMLElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const wasOpen=useRef(false);
  const matches=useMemo(()=>findRC31Routes(term),[term]);
  const close=()=>{setOpen(false);setTerm("");setSelected(null);};
  useEffect(()=>{
    const onKey=(e:globalThis.KeyboardEvent)=>{
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){
        e.preventDefault();setOpen(v=>!v);
      }else if(e.key==="Escape"){setOpen(false);}
    };
    document.addEventListener("keydown",onKey);
    return()=>document.removeEventListener("keydown",onKey);
  },[]);
  useEffect(()=>{
    if(!open){if(wasOpen.current){trigger.current?.focus();wasOpen.current=false;}return;}
    wasOpen.current=true;
    input.current?.focus();
    const old=document.body.style.overflow;
    document.body.style.overflow="hidden";
    return()=>{document.body.style.overflow=old;};
  },[open]);
  const trap=(e:ReactKeyboardEvent<HTMLElement>)=>{
    if(e.key!=="Tab")return;
    const nodes=Array.from(dialog.current?.querySelectorAll<HTMLElement>('input,button,a[href],[tabindex]:not([tabindex="-1"])')??[]);
    if(nodes.length===0)return;
    const first=nodes[0],last=nodes[nodes.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  };
  return <>
    <button type="button" className="rc32-home-action" ref={trigger}
      aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>
      Quick Find · 24 routes
    </button>
    {open&&<div className="rc32-quickfind-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}>
      <section role="dialog" aria-modal="true" aria-labelledby="rc32-quickfind-title" aria-describedby="rc32-quickfind-desc"
        ref={dialog} onKeyDown={trap} className="rc32-quickfind-dialog">
        <header className="rc32-quickfind-heading">
          <div><h2 id="rc32-quickfind-title">Find your way around Zakaria AI</h2>
          <p id="rc32-quickfind-desc">All 24 original RC31 destinations are indexed. Most are available only in the preserved offline app.</p></div>
          <button type="button" onClick={close} aria-label="Close Quick Find">Close</button>
        </header>
        <label htmlFor="rc32-quickfind-search">Search original destinations</label>
        <input ref={input} id="rc32-quickfind-search" type="search" autoComplete="off"
          value={term} onChange={e=>{setTerm(e.target.value);setSelected(null)}}/>
        <p role="status" aria-live="polite">{matches.length} matching original routes. Preview links are not full RC31 equivalents.</p>
        <ul className="rc32-quickfind-results">{matches.map(id=><li key={id}>
          {RC31_PREVIEW_PATHS[id]
            ? <Link to={RC31_PREVIEW_PATHS[id]??"/"} onClick={close}>
                <strong>{RC31_LABELS[id]}</strong>
                <small>{id==="home"?"Native Home candidate":"Limited Bolt preview; not an RC31 replacement"}</small>
              </Link>
            : <button type="button" onClick={()=>setSelected(id)}>
                <strong>{RC31_LABELS[id]}</strong>
                <small>Preserved RC31 only — not available in this React preview</small>
              </button>}
        </li>)}</ul>
        {selected&&<p role="status" className="rc32-warning">{RC31_LABELS[selected]} has not been migrated.
          Use the preserved standalone RC31 application for that route. This preview does not transfer your saved data.</p>}
      </section>
    </div>}
  </>;
}
