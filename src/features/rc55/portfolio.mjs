// RC55: bounded, local-only portable personal review snapshots. No storage or network.
function exact(value, keys) {
 return value!==null && typeof value==="object" && !Array.isArray(value) && Object.keys(value).length===keys.length && keys.every(k=>Object.prototype.hasOwnProperty.call(value,k));
}
export function canonicalEntry(value, resolve) {
 if(!exact(value,["target","marks"])) throw Error("Invalid review entry fields.");
 const t=value.target;
 if(t===null || typeof t!=="object" || Array.isArray(t)) throw Error("Invalid review target.");
 let target;
 if(t.course==="hifz"){
  if(!exact(t,["course","surah","start","end","stage"])||![t.surah,t.start,t.end].every(n=>Number.isInteger(n)&&n>=1&&n<=286)||t.surah>114||t.start>t.end||t.end-t.start>=30||!["Sabaq","Sabqi","Manzil"].includes(t.stage)) throw Error("Invalid Hifz target.");
  target={course:"hifz",surah:t.surah,start:t.start,end:t.end,stage:t.stage};
 }else{
  if(!exact(t,["course"])||!["alim","sanatayn","naazirah","arabic"].includes(t.course)) throw Error("Invalid course target.");
  target={course:t.course};
 }
 const round=resolve(target);
 if(!round||!Array.isArray(round.items)||round.items.length<1||round.items.length>30) throw Error("Invalid review portion.");
 const marks=value.marks;
 if(!Array.isArray(marks)||marks.length!==round.items.length||Array.from(marks).some(m=>!["unreviewed","independent","prompted","repeat","teacher"].includes(m))) throw Error("Invalid review outcomes.");
 return {target,marks:Array.from(marks)};
}
export function entryKey(entry) {return JSON.stringify(entry.target);}
export function validateEntries(values,resolve) {
 if(!Array.isArray(values)||values.length>12) throw Error("A portfolio can contain up to 12 review rounds.");
 const entries=Array.from(values,v=>canonicalEntry(v,resolve));
 if(new Set(entries.map(entryKey)).size!==entries.length) throw Error("Duplicate review target; nothing was imported.");
 return entries;
}
export function encodePortfolio(values,resolve) {
 return JSON.stringify({format:"zakaria-review-portfolio",version:1,entries:validateEntries(values,resolve)},null,2);
}
export function decodePortfolio(raw,resolve) {
 if(typeof raw!=="string"||raw.length>24000) throw Error("Portfolio text is too large or invalid.");
 let value;
 try{value=JSON.parse(raw)}catch{throw Error("Invalid portfolio JSON.");}
 if(!exact(value,["format","version","entries"])||value.format!=="zakaria-review-portfolio"||value.version!==1) throw Error("Unsupported review portfolio format.");
 return validateEntries(value.entries,resolve);
}
export function captureEntry(values,value,resolve,replace=false) {
 const entries=validateEntries(values,resolve),entry=canonicalEntry(value,resolve);
 const index=entries.findIndex(e=>entryKey(e)===entryKey(entry));
 if(index>=0){if(!replace)throw Error("This target already exists. Confirm replacement first.");return entries.map((e,i)=>i===index?entry:e);}
 if(entries.length>=12)throw Error("Portfolio full. Remove a round before adding another.");
 return [...entries,entry];
}
export function portfolioSummary(values,resolve) {
 const entries=validateEntries(values,resolve);
 const counts={unreviewed:0,independent:0,prompted:0,repeat:0,teacher:0};
 for(const e of entries)for(const m of e.marks)counts[m]++;
 const total=Object.values(counts).reduce((a,b)=>a+b,0);
 return {rounds:entries.length,total,reviewed:total-counts.unreviewed,counts};
}
