export const DAWAH_CONVERSATION_KEY="zakaria_dawah_conversation_v1";
export const DAWAH_CONVERSATION_LIMIT=12000;
export const emptyDawahConversation=()=>({version:1,context:"",topic:"",source:"",questions:"",nextStep:"",reflection:"",boundaries:[false,false,false]});
const LIMITS={context:300,topic:160,source:500,questions:1200,nextStep:500,reflection:800};
function plainObject(value){return typeof value==="object"&&value!==null&&!Array.isArray(value)}
export function parseDawahConversation(raw){
 if(raw===null)return emptyDawahConversation();
 if(typeof raw!=="string"||raw.length>DAWAH_CONVERSATION_LIMIT)throw Error("Saved conversation plan is oversized or unreadable.");
 let value;try{value=JSON.parse(raw)}catch{throw Error("Saved conversation plan is not valid JSON. It was not overwritten.")}
 const keys=["version",...Object.keys(LIMITS),"boundaries"];
 if(!plainObject(value)||Object.keys(value).length!==keys.length||keys.some(key=>!Object.hasOwn(value,key))||value.version!==1)throw Error("Saved conversation plan has an unsupported format.");
 for(const [key,max] of Object.entries(LIMITS))if(typeof value[key]!=="string"||value[key].length>max)throw Error("Saved conversation plan contains invalid "+key+".");
 if(!Array.isArray(value.boundaries)||value.boundaries.length!==3||!value.boundaries.every(item=>typeof item==="boolean"))throw Error("Saved conversation boundaries are invalid.");
 return {...value,boundaries:[...value.boundaries]};
}
export function serialiseDawahConversation(value){
 const parsed=parseDawahConversation(JSON.stringify(value));
 return JSON.stringify(parsed);
}
export function dawahConversationChanged(value,baseline){
 return serialiseDawahConversation(value)!==(baseline===null?serialiseDawahConversation(emptyDawahConversation()):serialiseDawahConversation(parseDawahConversation(baseline)));
}
export function saveDawahConversation(store,value,expected){
 const next=serialiseDawahConversation(value);
 const current=store.getItem(DAWAH_CONVERSATION_KEY);
 if(current!==expected)throw Error("Your saved preparation changed in another tab. Reload before saving; your draft is preserved.");
 if(next.length>DAWAH_CONVERSATION_LIMIT)throw Error("Preparation draft exceeds the storage limit.");
 try{
  store.setItem(DAWAH_CONVERSATION_KEY,next);
  if(store.getItem(DAWAH_CONVERSATION_KEY)!==next)throw Error("Saved preparation could not be verified.");
  return next;
 }catch(error){
  let restored=false;
  try{if(store.getItem(DAWAH_CONVERSATION_KEY)===next){if(expected===null)store.removeItem(DAWAH_CONVERSATION_KEY);else store.setItem(DAWAH_CONVERSATION_KEY,expected)}restored=store.getItem(DAWAH_CONVERSATION_KEY)===expected}catch{}
  if(error instanceof Error&&error.message.includes("restored"))throw error;
  throw Error(restored?"Save failed; the original preparation was restored.":"Save failed and restoration could not be confirmed. Export your draft before continuing.");
 }
}
export function dawahConversationExport(value){
 const p=parseDawahConversation(JSON.stringify(value));
 return ["Private Dawah / Tabligh conversation preparation","Personal planning only. Not a religious ruling, official itinerary or verified source.",...Object.entries(LIMITS).map(([key])=>key.toUpperCase()+": "+(p[key]||"Not added")),"PERSONAL BOUNDARIES: "+p.boundaries.map((v,i)=>["Ask permission before continuing","Respect a refusal or request to stop","Refer specialist religious questions to a qualified scholar"][i]+": "+(v?"Reviewed":"Not reviewed")).join("; ")].join("\n\n");
}
