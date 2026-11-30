// Personal timetable preparation; never an official feed or prayer calculation.
function validDate(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+"T12:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s&&s>="2025-01-01"&&s<="2100-12-31"}
function key(r){return JSON.stringify([r.mosque.trim().toLowerCase(),r.date])}
export function parseRows(raw){
 if(typeof raw!=="string"||raw.length>60000)throw Error("Timetable input exceeds limit.");
 const lines=raw.replace(/^\ufeff/,"").split(/\r?\n/).filter(l=>l.trim());
 if(lines.length<1||lines.length>31)throw Error("Paste 1–31 dated rows.");
 const seen=new Set();
 return lines.map((line,i)=>{
  const fields=line.split("\t").map(s=>s.trim());const [mosque,date,...values]=fields;
  const fail=message=>{throw Error("Row "+(i+1)+": "+message)};
  if(fields.length!==14||!mosque||mosque.length>80||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(mosque)||!validDate(date))fail("expected mosque, UK date and 12 time columns.");
  if(values.some(t=>t!==""&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))||!values.some(Boolean))fail("enter at least one valid 24-hour time.");
  const day=new Date(date+"T12:00:00Z").getUTCDay();
  if(day!==5&&values.slice(10).some(Boolean))fail("Jumu’ah times require Friday.");
  if(day===0&&date.slice(5,7)==="03"&&Number(date.slice(8))>=25&&values.some(t=>t.startsWith("01:")))fail("time is unavailable during UK spring clock change.");
  const times=Array.from({length:6},(_,j)=>values.slice(j*2,j*2+2));
  if(times.some(([a,b])=>a&&b&&b<a))fail("congregation precedes beginning.");
  const row={mosque,date,times},id=key(row);if(seen.has(id))fail("duplicate mosque and date.");seen.add(id);return row;
 });
}

export function compareRows(existing,incoming){
 if(!Array.isArray(existing)||existing.length>3660||!Array.isArray(incoming)||incoming.length<1||incoming.length>31)throw Error("Invalid timetable input.");
 const stored=new Map(),seen=new Set();
 for(const r of existing){const id=key(r);if(stored.has(id))throw Error("Duplicate saved date.");stored.set(id,r)}
 const items=incoming.map(row=>{const id=key(row);if(seen.has(id))throw Error("Duplicate imported date.");seen.add(id);const old=stored.get(id);
 const changes=old?row.times.flatMap((pair,i)=>pair.flatMap((value,j)=>value!==old.times[i][j]?[{prayer:i,kind:j===0?"beginning":"congregation",before:old.times[i][j],after:value}]:[])):[];
 return {row,status:!old?"new":changes.length?"conflict":"unchanged",changes}});
 const additions=items.filter(i=>i.status==="new").map(i=>i.row);
 if(existing.length+additions.length>3660)throw Error("Saved timetable capacity would be exceeded.");
 return {items,additions,newCount:additions.length,conflictCount:items.filter(i=>i.status==="conflict").length,unchangedCount:items.filter(i=>i.status==="unchanged").length};
}

export function coverage(rows,mosque,start,days){
 if(!validDate(start)||!Number.isInteger(days)||days<1||days>31||typeof mosque!=="string"||!mosque.trim()||mosque.length>80)throw Error("Choose a valid coverage range.");
 const map=new Map(rows.map(r=>[key(r),r]));
 const out=Array.from({length:days},(_,i)=>{const date=new Date(Date.parse(start+"T12:00:00Z")+i*86400000).toISOString().slice(0,10);if(!validDate(date))throw Error("Coverage exceeds date range.");
 const row=map.get(key({mosque,date})),friday=new Date(date+"T12:00:00Z").getUTCDay()===5;
 const expected=friday?12:10,entered=row?row.times.flat().slice(0,expected).filter(Boolean).length:0;
 return {date,expected,entered,status:!row?"missing":entered===expected?"complete":"partial"};});
 return {days:out,complete:out.filter(d=>d.status==="complete").length,partial:out.filter(d=>d.status==="partial").length,missing:out.filter(d=>d.status==="missing").length};
}
