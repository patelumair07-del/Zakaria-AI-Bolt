import {describe,it,expect} from "vitest";
import {collectBackupEntries,decryptLocalBackup,encryptLocalBackup,parseVault,previewMissing,restoreOnlyMissing,createTransferReceipt} from "./vaultBackup";
const KEY="zakaria_revision_session_v1_hifz",DAWAH="zakaria_dawah_prep_v1";
function store(initial:Record<string,string>={}){
 const rows=new Map(Object.entries(initial));
 return {getItem:(key:string)=>rows.get(key)??null,setItem:(key:string,value:string)=>{rows.set(key,value)},removeItem:(key:string)=>{rows.delete(key)},rows};
}
const sample=JSON.stringify({version:1,done:[true,false,false],mins:[15,15,30]});
describe("RC9 encrypted compatibility without cloud",()=>{
 it("encrypts and decrypts original AES-GCM/PBKDF2/AAD format",async()=>{
  const values=collectBackupEntries(store({[KEY]:sample}));
  const encrypted=await encryptLocalBackup(values,"a-passphrase-longer-than-12");
  const env=JSON.parse(encrypted);
  expect(env.kind).toBe("zakaria-ai-local-encrypted-vault");
  expect(env.iterations).toBe(310000);
  expect(Object.keys(env)).toHaveLength(8);
  expect(parseVault(encrypted).iv.length).toBe(12);
  const result=await decryptLocalBackup(encrypted,"a-passphrase-longer-than-12");
  expect(result[KEY]).toBe(sample);
  await expect(decryptLocalBackup(encrypted,"wrong-passphrase")).rejects.toThrow();
 });
 it("rejects tampered backup and does not restore anything",async()=>{
  const encrypted=await encryptLocalBackup({[KEY]:sample},"password-with-13-chars");
  const obj=JSON.parse(encrypted);obj.payload="AAAA"+obj.payload.slice(4);
  await expect(decryptLocalBackup(JSON.stringify(obj),"password-with-13-chars")).rejects.toThrow();
 });
 it("refuses an invalid seventh prayer record rather than silently dropping it",async()=>{
  await expect(encryptLocalBackup({[KEY]:sample,zakaria_portable_prayers_v1:"{}"},"password-with-13-chars")).rejects.toThrow();
 });
 it("restores only missing entries, leaving conflicts unchanged",()=>{
  const local=store({[DAWAH]:JSON.stringify({version:1,areas:Object.fromEntries(["qualities","taleem","mashwarah","gasht","khurooj","sharing"].map(k=>[k,[false,false,false]]))})});
  const incoming={[KEY]:sample,[DAWAH]:JSON.stringify({version:1,areas:Object.fromEntries(["qualities","taleem","mashwarah","gasht","khurooj","sharing"].map(k=>[k,[true,false,false]]))})};
  const before=local.getItem(DAWAH);const preview=previewMissing(incoming,local);
  expect(preview.map(v=>v.status)).toEqual(["missing","conflict"]);
  expect(restoreOnlyMissing(preview,local)).toEqual({restored:1,skipped:1});
  expect(local.getItem(KEY)).toBe(sample);expect(local.getItem(DAWAH)).toBe(before);
 });
 it("rejects stale state between preview and restore",()=>{
  const local=store(),preview=previewMissing({[KEY]:sample},local);
  local.setItem(KEY,"{new data}");
  expect(()=>restoreOnlyMissing(preview,local)).toThrow(/changed since preview/);
  expect(local.getItem(KEY)).toBe("{new data}");
 });
 it("refuses unreadable local records before export",()=>{
  expect(()=>collectBackupEntries(store({[KEY]:"{invalid"}))).toThrow(/unreadable/);
 });
});

describe("Content-free transfer receipts",()=>{
 it("does not reveal private keys, record bodies, passphrases or identity",()=>{
  const receipt=createTransferReceipt("encrypted-export",2,new Date("2026-11-24T10:00:00.000Z"));
  expect(receipt.recordCount).toBe(2);
  expect(JSON.stringify(receipt)).not.toContain("hifz");
  expect(JSON.stringify(receipt)).not.toContain("passphrase");
  expect(JSON.stringify(receipt)).not.toContain("user_id");
  expect(Object.values(receipt)).not.toContain(true);
 });
});

describe("RC34 failure injection",()=>{
 it("rolls back a storage write that mutates before throwing",()=>{
  const local=store();
  const preview=previewMissing({[KEY]:sample},local);
  const failing={...local,setItem:(key:string,value:string)=>{local.setItem(key,value);throw Error("injected failure")}};
  expect(()=>restoreOnlyMissing(preview,failing)).toThrow(/rolled back/);
  expect(local.getItem(KEY)).toBeNull();
 });
 it("rejects duplicate preview rows before any writes",()=>{
  const local=store(),preview=previewMissing({[KEY]:sample},local);
  expect(()=>restoreOnlyMissing([...preview,...preview],local)).toThrow(/Duplicate/);
  expect(local.getItem(KEY)).toBeNull();
 });
 it("rejects a forged missing status for an existing record",()=>{
  const local=store({[KEY]:sample}),preview=previewMissing({[KEY]:sample},local);
  expect(()=>restoreOnlyMissing([{...preview[0],status:"missing"}],local)).toThrow(/Invalid missing/);
  expect(local.getItem(KEY)).toBe(sample);
 });
});

describe("RC35 recovered seventh portable record",()=>{
 const prayerKey="zakaria_portable_prayers_v1",prayer=JSON.stringify({version:1,rows:[{mosque:"Test mosque",date:"2026-11-27",times:[["06:00","06:30"],["12:00",""],["",""],["",""],["",""],["12:30","13:00"]]}],format:"24",favorite:""});
 it("exports the original prayer key only with explicit inclusion",()=>{
  const local=store({[KEY]:sample,[prayerKey]:prayer});
  expect(collectBackupEntries(local)).toEqual({[KEY]:sample});
  expect(collectBackupEntries(local,true)).toEqual({[KEY]:sample,[prayerKey]:prayer});
 });
 it("round-trips the seventh schema through original encryption and missing-only restore",async()=>{
  const text=await encryptLocalBackup({[KEY]:sample,[prayerKey]:prayer},"password-with-13-chars");
  const decoded=await decryptLocalBackup(text,"password-with-13-chars");
  const local=store();
  expect(restoreOnlyMissing(previewMissing(decoded,local),local)).toEqual({restored:2,skipped:0});
  expect(local.getItem(prayerKey)).toBe(prayer);
 });
 it("leaves a conflicting timetable untouched",()=>{
  const local=store({[prayerKey]:JSON.stringify({version:1,rows:[],format:"24",favorite:""})});
  const before=local.getItem(prayerKey);
  expect(restoreOnlyMissing(previewMissing({[prayerKey]:prayer},local),local)).toEqual({restored:0,skipped:1});
  expect(local.getItem(prayerKey)).toBe(before);
 });
});

it("round-trips all seven original keys without dropping a record",async()=>{
 const keys=["hifz","alim","sanatayn","naazirah","arabic"].map(id=>"zakaria_revision_session_v1_"+id);
 const entries=Object.fromEntries(keys.map(key=>[key,sample]));
 entries[DAWAH]=JSON.stringify({version:1,areas:Object.fromEntries(["qualities","taleem","mashwarah","gasht","khurooj","sharing"].map(k=>[k,[true,false,true]]))});
 entries["zakaria_portable_prayers_v1"]=JSON.stringify({version:1,rows:[],format:"24",favorite:""});
 const text=await encryptLocalBackup(entries,"password-with-13-chars");
 const result=await decryptLocalBackup(text,"password-with-13-chars");
 expect(result).toEqual(entries);
 const local=store();
 expect(restoreOnlyMissing(previewMissing(result,local),local)).toEqual({restored:7,skipped:0});
 expect(Object.fromEntries(local.rows)).toEqual(entries);
 expect(createTransferReceipt("missing-only-restore",7).recordCount).toBe(7);
});

describe("RC36 backup consistency and isolated blocked records",()=>{
 it("rejects a changing snapshot including a newly created key",()=>{
  const local=store({[KEY]:sample});
  const changing={getItem:(key:string)=>{const value=local.getItem(key);if(key===DAWAH)local.setItem(KEY,"newer bytes");return value;}};
  expect(()=>collectBackupEntries(changing)).toThrow(/changed during backup/);
  expect(local.getItem(KEY)).toBe("newer bytes");
 });
 it("rejects a key that appears after its first read",()=>{
  const local=store({[KEY]:sample}),second="zakaria_revision_session_v1_alim";
  const changing={getItem:(key:string)=>{const value=local.getItem(key);if(key===DAWAH)local.setItem(second,sample);return value;}};
  expect(()=>collectBackupEntries(changing)).toThrow(/changed during backup/);
 });
 it("restores readable missing records without touching a blocked key",()=>{
  const local=store(),blocked="zakaria_revision_session_v1_alim";
  const restricted={...local,getItem:(key:string)=>{if(key===blocked)throw Error("unreadable");return local.getItem(key);}};
  const preview=previewMissing({[KEY]:sample,[blocked]:sample},restricted);
  expect(preview.map(r=>r.status)).toEqual(["missing","blocked"]);
  expect(restoreOnlyMissing(preview,restricted)).toEqual({restored:1,skipped:1});
  expect(local.getItem(blocked)).toBeNull();
 });
 it("does not report success or overwrite newer bytes if a prior restored key changes",()=>{
  const local=store(),other="zakaria_revision_session_v1_alim";
  const preview=previewMissing({[KEY]:sample,[other]:sample},local);
  const changing={...local,setItem:(key:string,value:string)=>{local.setItem(key,value);if(key===other)local.setItem(KEY,"newer bytes");}};
  expect(()=>restoreOnlyMissing(preview,changing)).toThrow(/rollback is unverified/);
  expect(local.getItem(KEY)).toBe("newer bytes");expect(local.getItem(other)).toBeNull();
 });
});

describe("RC42 bounded local preview and unchanged format",()=>{
 it("marks oversized local records blocked without retaining their contents in the preview",()=>{
  const local=store({[KEY]:" ".repeat(1025)}),rows=previewMissing({[KEY]:sample},local);
  expect(rows[0].status).toBe("blocked");expect(rows[0].original).toBeNull();expect(restoreOnlyMissing(rows,local)).toEqual({restored:0,skipped:1});expect(local.getItem(KEY)).toBe(" ".repeat(1025));
 });
 it("rejects forged receipt actions",()=>expect(()=>createTransferReceipt("forged" as never,1)).toThrow());
 it("rejects oversized text before parsing",()=>expect(()=>parseVault(" ".repeat(4_200_001))).toThrow(/exceeds/));
});

describe("RC98 private Dawah conversation encrypted-backup compatibility",()=>{
 const planKey="zakaria_dawah_conversation_v1";
 const plan=JSON.stringify({version:1,context:"General preparation",topic:"Neighbourhood conversation",source:"Teacher-approved reading to verify",questions:"What should I clarify?",nextStep:"Reflect privately",reflection:"Review what I learned",boundaries:[true,true,true]});
 it("includes the new private plan by default while prayer remains opt-in",()=>{
  const local=store({[KEY]:sample,[planKey]:plan});
  expect(collectBackupEntries(local)).toEqual({[KEY]:sample,[planKey]:plan});
  expect(collectBackupEntries(local,true)).toEqual({[KEY]:sample,[planKey]:plan,zakaria_portable_prayers_v1:undefined});
 });
 it("round-trips the new plan through the existing encrypted envelope and missing-only restore",async()=>{
  const text=await encryptLocalBackup({[KEY]:sample,[planKey]:plan},"password-with-13-chars");
  const decoded=await decryptLocalBackup(text,"password-with-13-chars");
  expect(decoded[planKey]).toBe(plan);
  const local=store();
  expect(restoreOnlyMissing(previewMissing(decoded,local),local)).toEqual({restored:2,skipped:0});
  expect(local.getItem(planKey)).toBe(plan);
 });
 it("accepts eight supported record types and preserves seven-key historical files",async()=>{
  const keys=["hifz","alim","sanatayn","naazirah","arabic"].map(id=>"zakaria_revision_session_v1_"+id);
  const entries=Object.fromEntries(keys.map(key=>[key,sample]));
  entries[DAWAH]=JSON.stringify({version:1,areas:Object.fromEntries(["qualities","taleem","mashwarah","gasht","khurooj","sharing"].map(k=>[k,[false,false,false]]))});
  entries["zakaria_portable_prayers_v1"]=JSON.stringify({version:1,rows:[],format:"24",favorite:""});
  entries[planKey]=plan;
  const encrypted=await encryptLocalBackup(entries,"password-with-13-chars");
  const decoded=await decryptLocalBackup(encrypted,"password-with-13-chars");
  expect(decoded).toEqual(entries);
  expect(createTransferReceipt("encrypted-export",8).recordCount).toBe(8);
  expect(()=>createTransferReceipt("encrypted-export",9)).toThrow();
 });
});
