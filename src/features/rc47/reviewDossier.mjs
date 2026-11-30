// RC47 review workspace; personal notes only, no network or storage.
const COUNTS=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const MAX_ITEMS=12;
function cleanField(value,max,required=false){
 if(typeof value!=="string"||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value))throw Error("Invalid text field.");
 const text=value.trim();if(required&&!text)throw Error("Enter the claim or question.");return text;
}
function normalizeDigits(s){return s.replace(/[\u0660-\u0669\u06f0-\u06f9]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)<0x06f0?0x0660:0x06f0)))}
export function canonicalReference(s){
 const normalized=normalizeDigits(cleanField(s,40)).replace(/\s*([:\-–])\s*/g,"$1");
 if(!normalized)return null;
 const m=/^([1-9]\d{0,2}):([1-9]\d{0,2})(?:[-–]([1-9]\d{0,2}))?$/.exec(normalized);
 if(!m)throw Error("Use a reference such as 2:255 or 1:1-7.");
 const surah=+m[1],first=+m[2],last=m[3]?+m[3]:first;
 if(surah>COUNTS.length||first>last||last>COUNTS[surah-1])throw Error("Reference is outside the surah or reversed.");
 return {surah,first,last,label:surah+":"+first+(last===first?"":"-"+last),url:"https://quran.com/"+surah+"/"+first+(last===first?"":"-"+last)};
}

export function validateEntry(input){
 if(!input||typeof input!=="object"||Array.isArray(input)||!["quran","hadith","fiqh","other"].includes(input.kind))throw Error("Choose a source category.");
 const claim=cleanField(input.claim,1000,true),notes=cleanField(input.notes,1500),source=cleanField(input.source,300),question=cleanField(input.question,500);
 const reference=input.kind==="quran"?canonicalReference(input.reference):null;
 if(input.kind==="quran"&&!reference)throw Error("Enter a Qur’an reference to compare.");
 if(input.kind!=="quran"&&cleanField(input.reference,40))throw Error("Only Qur’an references belong in the numeric reference field.");
 if(!Array.isArray(input.checks)||input.checks.length!==4||input.checks.some(v=>typeof v!=="boolean"))throw Error("Invalid checklist.");
 return {kind:input.kind,claim,notes,source,question,reference:reference?.label??"",checks:[...input.checks]};
}

export function updateDossier(items,input,index=null){
 if(!Array.isArray(items)||items.length>MAX_ITEMS)throw Error("Invalid review list.");
 const rows=items.map(validateEntry);const item=validateEntry(input);
 if(index===null){if(rows.length>=MAX_ITEMS)throw Error("Review workspace is full.");return [...rows,item]}
 if(!Number.isInteger(index)||index<0||index>=rows.length)throw Error("Unknown review item.");
 return rows.map((v,i)=>i===index?item:v);
}

export function removeDossier(items,index){
 if(!Array.isArray(items)||items.length>MAX_ITEMS||!Number.isInteger(index)||index<0||index>=items.length)throw Error("Unknown review item.");
 return items.map(validateEntry).filter((_,i)=>i!==index);
}

export function summarizeDossier(items){
 if(!Array.isArray(items)||items.length>MAX_ITEMS)throw Error("Invalid review list.");
 const rows=items.map(validateEntry);
 return {items:rows.length,checks:rows.reduce((n,r)=>n+r.checks.filter(Boolean).length,0),totalChecks:rows.length*4,questions:rows.filter(r=>r.question).length,linkedReferences:rows.filter(r=>r.kind==="quran").length};
}

export function exportDossier(items){
 const summary=summarizeDossier(items);
 if(!summary.items)throw Error("Add an item before exporting.");
 return ["Zakaria AI — personal source review dossier","UNVERIFIED personal notes. No source authentication, ruling, teacher review or institutional approval is implied.","Review steps checked: "+summary.checks+"/"+summary.totalChecks,"",...items.map(validateEntry).map((r,i)=>[
  "Item "+(i+1)+" — "+r.kind,"Claim or question: "+r.claim,"Reference: "+(r.reference||"Not supplied"),...(r.reference?["Reference navigation only: "+canonicalReference(r.reference).url]:[]),"User-entered source: "+(r.source||"Not supplied"),"Personal notes: "+(r.notes||"None"),"Question for qualified reviewer: "+(r.question||"None"),"Personal checklist: "+r.checks.map(v=>v?"checked":"not checked").join(", "),""
 ].join("\n"))].join("\n");
}
