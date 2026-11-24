/** Match the server's 2,000-character message, 20-turn and 128 KiB payload caps. */
import type {ChatMessage} from "../../features/chat/types";
export const MAX_CHAT_LENGTH=2000;
export const MAX_HISTORY_MESSAGES=20;
export const MAX_REQUEST_BYTES=128*1024;
export function makeChatPayload(message:string,history:readonly ChatMessage[]=[]){
 if(typeof message!=="string"||!message.trim()||message.length>MAX_CHAT_LENGTH)throw Error("Enter a question of 1–2,000 characters.");
 const selected=history.filter(m=>(m.role==="user"||m.role==="assistant"&&m.status==="live")&&m.status!=="loading"&&m.status!=="error"&&m.content.trim()).slice(-MAX_HISTORY_MESSAGES).map(m=>({role:m.role,content:m.content.slice(0,MAX_CHAT_LENGTH)}));
 const body=()=>JSON.stringify({message,history:selected});
 while(selected.length&&new TextEncoder().encode(body()).byteLength>MAX_REQUEST_BYTES)selected.shift();
 const result=body();if(new TextEncoder().encode(result).byteLength>MAX_REQUEST_BYTES)throw Error("Question exceeds the request limit.");
 return result;
}
