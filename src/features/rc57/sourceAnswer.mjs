// RC57: local source-first answer orchestration. No model, fetch, storage, or publication.
const MODES=["reviewed","quran","website","study"];
const CATEGORIES=["islamic","quran","hadith","worship","tabligh","zakaria","rida","community"];
const PROVENANCE={islamic:"general-islamic",quran:"general-islamic",hadith:"general-islamic",worship:"general-islamic",tabligh:"tabligh",zakaria:"official-zakaria",rida:"official-zakaria",community:"official-zakaria"};
const STUDY_LINKS=[
 {id:"revision",label:"Learning Goals · Hifz and Madrasah",path:"/learning-goals",pattern:/\b(?:hifz|hifdh|sabaq|sabqi|manzil|alimiyyah|sanatayn|naazirah|nazarah|arabic|tajweed|memorisation|memorization)\b|حفظ|مدرسہ/u},
 {id:"planner",label:"Personal revision calendar",path:"/revision",pattern:/\b(?:revise|revision|plan|planner|calendar|schedule|study|routine)\b/u},
 {id:"sources",label:"Source review and knowledge library",path:"/source-review",pattern:/\b(?:source|verify|reference|hadith|citation|review|evidence)\b/u},
 {id:"scholar",label:"Prepare a scholar question",path:"/scholar",pattern:/\b(?:scholar|teacher|imam|mufti|ruling|fatwa|question)\b/u},
 {id:"dawah",label:"Dawah and Tabligh preparation",path:"/activities",pattern:/\b(?:dawah|tabligh|taleem|mashwarah|gasht|khurooj)\b/u},
 {id:"quran",label:"Qur’an reference finder",path:"/quran-references",pattern:/\b(?:quran|ayah|surah|verse|qur'an)\b|قرآن/u}
];
function textField(v,max){return typeof v==="string"&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v)&&!!v.trim()}
function approvedEvidence(d){
 if(!d||typeof d!=="object"||!CATEGORIES.includes(d.category)||d.provenance!==PROVENANCE[d.category]||d.approved!==true||d.verificationStatus!=="verified"||!["en","ar","ur","bn"].includes(d.language))return null;
 if(![[d.id,160],[d.title,240],[d.content,12000],[d.sourceTitle,400],[d.approvedBy,240]].every(([v,max])=>textField(v,max)))return null;
 const s=d.sourceReference;
 if(!s||typeof s!=="object")return null;
 let reference;
 if(s.kind==="text"&&textField(s.reference,1000))reference=s.reference.trim();
 else if(s.kind==="url"&&textField(s.url,1000)){try{const url=new URL(s.url);if(url.protocol!=="https:"||url.username||url.password||url.port||url.hostname.length<3)return null;reference=url.href}catch{return null}}
 else return null;
 return {id:d.id,title:d.title,content:d.content,category:d.category,provenance:d.provenance,language:d.language,sourceTitle:d.sourceTitle,reference,reviewer:d.approvedBy};
}
function result(mode,status,message,extra={}){return {mode,status,message,records:[],references:[],websiteIds:[],studyIds:[],...extra}}
export function sourceAnswer(request,deps){
 const mode=request?.mode;
 if(!MODES.includes(mode)||!textField(request?.query,mode==="website"?500:1200))return result(MODES.includes(mode)?mode:"reviewed","invalid","Enter a valid question or exact reference within the character limit.");
 const query=request.query.trim();
 if(mode==="reviewed"){
  const category=request.category??"all";
  if(category!=="all"&&!CATEGORIES.includes(category))return result(mode,"invalid","Choose a supported knowledge category.");
  let response;try{response=deps.retrieve(query,category==="all"?undefined:category,5)}catch{return result(mode,"unavailable","The reviewed library could not be searched. No answer was generated.")}
  if(!response||response.status!=="found"||!Array.isArray(response.documents))return result(mode,"unavailable","No approved matching source is available. No religious answer was generated. Consult a qualified scholar or check the original source.");
  if(response.documents.length>20)return result(mode,"unavailable","The reviewed library returned an invalid result set. No answer was generated.");
  const docs=response.documents,counts=new Map();
  for(const d of docs)if(d&&typeof d.id==="string")counts.set(d.id,(counts.get(d.id)||0)+1);
  const records=docs.filter(d=>d&&counts.get(d.id)===1&&(category==="all"||d.category===category)).map(approvedEvidence).filter(Boolean).slice(0,5);
  if(!records.length)return result(mode,"unavailable","No matching record has complete approved source metadata. No religious answer was generated.");
  return result(mode,"found","These are existing reviewed records, reproduced without AI interpretation. They are not a personalised ruling.",{records});
 }
 if(mode==="quran"){
  const parts=query.split(/[,;،؛\n]/u).map(s=>s.trim());
  if(parts.length<1||parts.length>6||parts.some(s=>!s))return result(mode,"invalid","Enter one to six exact Qur’an references separated by commas, for example 2:255, 1:1-7.");
  const references=[];
  try{for(const part of parts){const ref=deps.reference(part);if(!ref||!Number.isInteger(ref.surah)||!Number.isInteger(ref.first)||!Number.isInteger(ref.last)||ref.surah<1||ref.surah>114||ref.first<1||ref.last<ref.first||ref.last>286)throw Error("invalid");const label=ref.surah+":"+ref.first+(ref.first===ref.last?"":"-"+ref.last);const url="https://quran.com/"+ref.surah+"/"+ref.first+(ref.first===ref.last?"":"-"+ref.last);if(ref.label!==label||ref.url!==url)throw Error("invalid");if(!references.some(r=>r.label===label))references.push({label,url});}}
  catch{return result(mode,"invalid","At least one reference is invalid. Check every surah and ayah range; no partial set was accepted.")}
  return result(mode,"found","Reference numbering checked. These links are navigation only; verse text, translations and tafsir have not been retrieved or verified.",{references});
 }
 if(mode==="website"){
  let guide;try{guide=deps.website(query)}catch{return result(mode,"unavailable","The offline website directory could not be searched.")}
  if(!guide||!["matched","unmatched"].includes(guide.status)||!Array.isArray(guide.ids))return result(mode,"invalid","Enter a website question of 1–500 characters.");
  const ids=[...new Set(guide.ids.filter(id=>typeof id==="string"&&deps.websiteIds.includes(id)))].slice(0,5);
  if(!ids.length)return result(mode,"unavailable","No listed website reference is available.");
  return result(mode,guide.status==="matched"?"found":"unavailable","Public website navigation only. No current timetable, service details or religious ruling has been verified.",{websiteIds:ids});
 }
 const norm=query.normalize("NFKC").toLowerCase().replace(/[’ʼ]/gu,"'").replace(/[\u064b-\u065f\u0670]/gu,"");
 const studyIds=STUDY_LINKS.filter(s=>s.pattern.test(norm)).map(s=>s.id).slice(0,4);
 return result(mode,studyIds.length?"found":"unavailable",studyIds.length?"These existing personal learning tools may help. No study record has been changed.":"No specific tool matched. Start with Learning Goals or prepare a scholar question.",{studyIds:studyIds.length?studyIds:["revision","scholar"]});
}
export function studyDestination(id){const s=STUDY_LINKS.find(s=>s.id===id);return s?{label:s.label,path:s.path}:null}
export function answerReport(r,websiteSources){
 if(!r||!MODES.includes(r.mode)||!["found","invalid","unavailable"].includes(r.status))throw Error("No valid evidence response.");
 return ["Zakaria AI — private source-first reference report","Not a fatwa, live AI answer or independent source verification.",r.message,...r.records.map(d=>[d.title,d.content,"Source: "+d.sourceTitle,"Reference (plain text): "+d.reference,"Recorded reviewer: "+d.reviewer,"Provenance: "+d.provenance].join("\n")),...r.references.map(x=>"Reference navigation only: "+x.label+" — "+x.url),...r.websiteIds.map(id=>websiteSources.find(s=>s.id===id)).filter(Boolean).map(s=>"Public website navigation only: "+s.title+" — "+s.url),...r.studyIds.map(studyDestination).filter(Boolean).map(s=>"Personal study tool: "+s.label)].join("\n\n");
}
