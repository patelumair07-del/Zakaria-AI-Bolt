// RC60: one-record-at-a-time, local-only privacy removal. Never enumerate unknown keys.
const MAX_RECORD=2400000;
function eligible(records,key){
 if(!Array.isArray(records)||typeof key!=="string")return null;
 const matches=records.filter(r=>r&&r.key===key);
 if(matches.length!==1)return null;
 const row=matches[0];
 return ["Encrypted vault eligible","Separate plaintext records"].includes(row.group)&&typeof row.label==="string"&&typeof row.vault==="boolean"?row:null;
}
export function prepareLocalRemoval(store,records,key,guest){
 if(typeof guest!=="function"||guest()!==true)throw Error("Sign out before preparing a guest record removal.");
 const row=eligible(records,key);if(!row)throw Error("This record is outside the supported removal inventory.");
 let original;
 try{original=store.getItem(key)}catch{throw Error("Local storage is unavailable. No removal attempted.")}
 if(original===null)throw Error("This record is already absent.");
 if(typeof original!=="string"||original.length>MAX_RECORD)throw Error("Record is unreadable or too large. Use browser site-data controls instead.");
 let open=true;
 function cancel(){open=false;original=null}
 function commit(phrase,acknowledged){
  if(!open)throw Error("Removal preview expired. Inspect the record again.");
  if(phrase!=="REMOVE"||acknowledged!==true)throw Error("Explicit confirmation is required.");
  if(guest()!==true){cancel();throw Error("Account session changed. Removal blocked.")}
  let current;
  try{current=store.getItem(key)}catch{cancel();throw Error("Storage is unavailable. No removal attempted.")}
  if(current!==original){cancel();throw Error("Record changed since preview. No removal attempted.")}
  if(guest()!==true){cancel();throw Error("Account session changed. Removal blocked.")}
  cancel();
  // No rollback: restoring a deliberately removed or concurrently changed value is unsafe.
  try{store.removeItem(key)}catch{return {status:"uncertain"}}
  try{return {status:store.getItem(key)===null?"removed":"uncertain"}}catch{return {status:"uncertain"}}
 }
 return {key,label:row.label,vault:row.vault===true,cancel,commit};
}
