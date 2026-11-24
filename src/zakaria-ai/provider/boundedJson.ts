/** Strict, bounded JSON decoding with cancellation through the entire body read.
 * No network access of its own. The caller owns the request timeout. */
export async function readBoundedJson(response:Response,maxBytes:number,signal:AbortSignal):Promise<unknown>{
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>1_000_000)throw Error("Invalid response limit.");
 if(signal.aborted)throw new DOMException("Aborted","AbortError");
 const length=response.headers.get("content-length");
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>maxBytes))throw Error("Response exceeds byte limit.");
 if(!response.body)throw Error("Missing response body.");
 const reader=response.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
 let bytes=0,raw="",complete=false;
 let rejectAbort:(reason:unknown)=>void=()=>{};
 const abort=new Promise<never>((_resolve,reject)=>{rejectAbort=reject});
 const onAbort=()=>rejectAbort(new DOMException("Aborted","AbortError"));
 signal.addEventListener("abort",onAbort,{once:true});
 try{
  if(signal.aborted)onAbort();
  while(true){
   const part=await Promise.race([reader.read(),abort]);
   if(signal.aborted)throw new DOMException("Aborted","AbortError");
   if(part.done)break;
   bytes+=part.value.byteLength;if(bytes>maxBytes)throw Error("Response exceeds byte limit.");
   raw+=decoder.decode(part.value,{stream:true});
  }
  raw+=decoder.decode();const value:unknown=JSON.parse(raw);complete=true;return value;
 }finally{
  signal.removeEventListener("abort",onAbort);
  if(!complete){try{void reader.cancel().catch(()=>{})}catch{}}
  try{reader.releaseLock()}catch{}
 }
}
