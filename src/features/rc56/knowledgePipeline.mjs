// RC56: pure pending-review packet codec and deterministic search of already authorised records.
export const TABLIGH_TOPIC_LABELS = Object.freeze({qualities:"Qualities", taleem:"Taleem", mashwarah:"Mashwarah", gasht:"Gasht", khurooj:"Khurooj", sharing:"Sharing", general:"General / legacy material"});
const draftKeys=["category","language","title","claim","sourceTitle","sourceReference","websiteId","reviewQuestion","tablighTopic"];
const legacyDraftKeys=draftKeys.filter(k=>k!=="tablighTopic");
function exact(v,keys){return !!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k))}
function field(v,max,required=true){if(typeof v!=="string"||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v))throw Error("Invalid draft text.");const out=v.trim();if(required&&!out)throw Error("Complete the required source fields.");return out}
function draftIdentity(d){return JSON.stringify([d.category,d.language,d.title,d.claim,d.sourceTitle,d.sourceReference,d.websiteId,d.tablighTopic??""].map(s=>s.normalize("NFKC").toLowerCase().replace(/\s+/gu," ").trim()))}
function normalise(s){return s.normalize("NFKD").replace(/\p{M}/gu,"").replace(/\u0640/gu,"").normalize("NFKC").toLowerCase().replace(/[’'ʼ]/gu,"").replace(/[^\p{L}\p{N}]+/gu," ").trim()}
function queryTerms(q){if(typeof q!=="string"||q.length>1200)return [];const stop=new Set("a an the is are was were what how why where when who which can could should would do does did i me my you your of in on to for and or about please tell explain give with from it this that".split(" "));const terms=[...new Set(normalise(q).split(/\s+/u).filter(t=>t.length>1&&!stop.has(t)))];return terms.length<=24?terms:[]}
export function sourceDraft(v,allowedSources){
 if(!exact(v,draftKeys)&&!exact(v,legacyDraftKeys))throw Error("Unexpected draft fields. Approval metadata is not accepted.");
 const category=v.category,language=v.language;
 if(!["islamic","quran","hadith","worship","tabligh","zakaria","rida","community"].includes(category)||!["en","ar","ur","bn"].includes(language))throw Error("Unsupported category or language.");
 const local=["zakaria","rida","community"].includes(category);
 const tablighTopic=field(v.tablighTopic??(category==="tabligh"?"general":""),32,category==="tabligh");
 if(category==="tabligh"&&!Object.prototype.hasOwnProperty.call(TABLIGH_TOPIC_LABELS,tablighTopic))throw Error("Choose a supported Tabligh topic.");
 if(category!=="tabligh"&&tablighTopic)throw Error("A Tabligh topic can only be used with the Tabligh category.");
 const websiteId=field(v.websiteId,32,false);
 const selected=websiteId?allowedSources.find(s=>s.id===websiteId):null;
 if(websiteId&&(!local||!selected))throw Error("Choose a listed Zakaria source for a community draft.");
 const title=field(v.title,160),claim=field(v.claim,1600),sourceTitle=field(v.sourceTitle,240),sourceReference=field(v.sourceReference,400),reviewQuestion=field(v.reviewQuestion,800);
 return {category,language,title,claim,sourceTitle,sourceReference,websiteId,reviewQuestion,tablighTopic};
}
export function validateBatch(v,allowedSources){if(!Array.isArray(v)||v.length>20)throw Error("A review packet can contain at most 20 drafts.");const rows=Array.from(v,d=>sourceDraft(d,allowedSources));if(new Set(rows.map(draftIdentity)).size!==rows.length)throw Error("Duplicate source draft.");return rows}
export function saveDraft(rows,draft,index,allowedSources){const list=validateBatch(rows,allowedSources),clean=sourceDraft(draft,allowedSources);if(index!==null&&(!Number.isInteger(index)||index<0||index>=list.length))throw Error("Draft selection changed.");return validateBatch(index===null?[...list,clean]:list.map((r,i)=>i===index?clean:r),allowedSources)}
export function encodePacket(rows,allowedSources){return JSON.stringify({format:"zakaria-knowledge-review-packet",version:2,status:"pending-review",entries:validateBatch(rows,allowedSources)},null,2)}
export function decodePacket(raw,allowedSources){if(typeof raw!=="string"||raw.length>180000)throw Error("Packet text is invalid or too large.");let v;try{v=JSON.parse(raw)}catch{throw Error("Invalid review packet JSON.");}if(!exact(v,["format","version","status","entries"])||v.format!=="zakaria-knowledge-review-packet"||![1,2].includes(v.version)||v.status!=="pending-review")throw Error("Only version 1 or 2 pending-review packets are accepted.");const entries=v.version===1&&Array.isArray(v.entries)?v.entries.map(d=>({...d,tablighTopic:d.category==="tabligh"?"general":""})):v.entries;return validateBatch(entries,allowedSources)}
export function rankApproved(query,documents,limit=5){
 if(!Number.isInteger(limit)||limit<1||limit>20||!Array.isArray(documents))return [];
 const terms=queryTerms(query);if(!terms.length)return [];
 const ids=new Map();for(const d of documents){if(d&&typeof d.id==="string"&&d.id.trim())ids.set(d.id,(ids.get(d.id)||0)+1)}
 const ranked=[];
 for(const d of documents){
  if(!d||typeof d.id!=="string"||!d.id.trim()||ids.get(d.id)!==1||![d.title,d.content,d.sourceTitle].every(s=>typeof s==="string"&&s.trim()))continue;
  const titleText=normalise(d.title),bodyText=normalise(d.content),sourceText=normalise(d.sourceTitle+" "+(typeof d.subcategory==="string"?d.subcategory:""));
  const title=new Set(titleText.split(" ")),body=new Set(bodyText.split(" ")),source=new Set(sourceText.split(" "));
  let matched=0,score=0;
  for(const term of terms){const a=title.has(term),b=body.has(term),c=source.has(term);if(a||b||c)matched++;score+=(a?10:0)+(b?3:0)+(c?2:0)}
  if(matched<Math.ceil(terms.length*0.6))continue;
  if(titleText===terms.join(" "))score+=20;
  else if(titleText.startsWith(terms.join(" ")))score+=12;
  else if(terms.length>1&&titleText.includes(terms.join(" ")))score+=8;
  ranked.push({document:d,matched,score});
 }
 return ranked.sort((a,b)=>b.matched-a.matched||b.score-a.score||(a.document.id<b.document.id?-1:a.document.id>b.document.id?1:0)).slice(0,limit).map(r=>r.document)
}
