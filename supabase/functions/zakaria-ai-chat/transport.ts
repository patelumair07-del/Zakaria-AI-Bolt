export class PayloadLimitError extends Error { constructor(){super("JSON exceeds byte limit.");this.name="PayloadLimitError"} }
/** Strict, bounded JSON decoding with cancellation through the entire body read.
 * No network access of its own. The caller owns the request timeout. */
export async function readBoundedJson(response:Pick<Response,"headers"|"body">,maxBytes:number,signal:AbortSignal):Promise<unknown>{
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>1_000_000)throw Error("Invalid response limit.");
 const cancelUnread=()=>{try{void response.body?.cancel().catch(()=>{})}catch{}};
 if(signal.aborted){cancelUnread();throw new DOMException("Aborted","AbortError");}
 const length=response.headers.get("content-length");
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>maxBytes)){cancelUnread();throw new PayloadLimitError();}
 if(!response.body)throw Error("Missing response body.");
 const reader=response.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
 let bytes=0,raw="",complete=false;
 async function nextChunk(){
  if(signal.aborted)throw new DOMException("Aborted","AbortError");
  let rejectAbort:(reason:unknown)=>void=()=>{};
  const abort=new Promise<never>((_resolve,reject)=>{rejectAbort=reject});
  const onAbort=()=>rejectAbort(new DOMException("Aborted","AbortError"));
  signal.addEventListener("abort",onAbort,{once:true});
  try{if(signal.aborted)onAbort();return await Promise.race([reader.read(),abort])}
  finally{signal.removeEventListener("abort",onAbort)}
 }
 try{
  while(true){
   const part=await nextChunk();
   if(signal.aborted)throw new DOMException("Aborted","AbortError");
   if(part.done)break;
   bytes+=part.value.byteLength;if(bytes>maxBytes)throw new PayloadLimitError();
   raw+=decoder.decode(part.value,{stream:true});
  }
  raw+=decoder.decode();const value:unknown=JSON.parse(raw);complete=true;return value;
 }finally{
  if(!complete){try{void reader.cancel().catch(()=>{})}catch{}}
  try{reader.releaseLock()}catch{}
 }
}

/** Narrow validation of returned translation metadata, not scholarly authentication. */
export function validTranslation(data:unknown,surah:number,ayah:number,edition:string):data is {text:string;numberInSurah:number;surah:{number:number};edition:{identifier:string;englishName:string}} {
 if(!data||typeof data!=="object"||Array.isArray(data))return false;
 const v=data as {text?:unknown;numberInSurah?:unknown;surah?:{number?:unknown};edition?:{identifier?:unknown;englishName?:unknown}};
 return typeof v.text==="string"&&v.text.trim().length>0&&v.text.length<=12000&&v.numberInSurah===ayah&&v.surah?.number===surah&&v.edition?.identifier===edition&&v.edition?.englishName==="Saheeh International";
}
export function validRateCount(value:unknown):value is number{return typeof value==="number"&&Number.isSafeInteger(value)&&value>=1}
export function mediaTypeIsJson(value:string|null):boolean{return typeof value==="string"&&/^application\/json(?:\s*;\s*charset\s*=\s*(?:"utf-8"|utf-8))?\s*$/i.test(value.trim())}
export function allowedBrowserOrigin(origin:string|null,configured:string):boolean {
 if(origin===null)return true;
 try{const parsed=new URL(configured);return parsed.protocol==="https:"&&parsed.origin===configured&&origin===configured&&configured!=="https://not-configured.invalid"}catch{return false}
}
