import {afterEach,describe,expect,it,vi} from "vitest";
import {createStagingVault,readStagingVault,signIn,signOut,stagingVaultEnabled} from "../rc35/stagingSession";
import {encryptLocalBackup,decryptLocalBackup,previewMissing,restoreOnlyMissing,collectBackupEntries,type EncryptedEnvelope} from "../rc32/vaultBackup";
import {blankStudy,type LocalStore} from "../rc32/legacyRecords";
const base="https://xuibdmkeuuildziobylk.supabase.co",id="00000000-0000-4000-8000-000000000001",other="00000000-0000-4000-8000-000000000002",key="zakaria_revision_session_v1_hifz";
const session={access_token:"aaaa.bbbb.cccc",expires_in:3600,user:{id,is_anonymous:false}};
function settings(){vi.stubEnv("VITE_ZAKARIA_STAGING_AUTH","true");vi.stubEnv("VITE_SUPABASE_URL",base);vi.stubEnv("VITE_SUPABASE_ANON_KEY","sb_publishable_fixture");vi.stubEnv("VITE_ZAKARIA_STAGING_VAULT","true")}
const store=(values:Record<string,string>):LocalStore=>{const m=new Map(Object.entries(values));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>{m.set(k,v)},removeItem:k=>{m.delete(k)}}};
afterEach(async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(null,{status:204})));await signOut().catch(()=>{});vi.unstubAllEnvs();vi.unstubAllGlobals()});
describe("RC62 encrypted staging service integration (synthetic fetch only)",()=>{
 it("keeps transport disabled without explicit opt-in",async()=>{
  settings();vi.stubEnv("VITE_ZAKARIA_STAGING_VAULT","false");const spy=vi.fn();vi.stubGlobal("fetch",spy);
  expect(stagingVaultEnabled()).toBe(false);await expect(readStagingVault(new AbortController().signal)).rejects.toThrow();expect(spy).not.toHaveBeenCalled()
 });
 it("encrypts original learning data, verifies owner-bound upload, decrypts and restores missing only",async()=>{
  settings();const source=store({[key]:JSON.stringify(blankStudy())}),password="synthetic-passphrase-123",entries=collectBackupEntries(source,false);
  const envelope=JSON.parse(await encryptLocalBackup(entries,password)) as EncryptedEnvelope;
  const row={id:other,user_id:id,slot:"primary",envelope};
  const spy=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(session))).mockResolvedValueOnce(new Response("[]")).mockResolvedValueOnce(new Response(JSON.stringify([row]))).mockResolvedValueOnce(new Response(JSON.stringify([row])));
  vi.stubGlobal("fetch",spy);await signIn("synthetic@example.org","test-password-123");
  const created=await createStagingVault(envelope,new AbortController().signal);
  const req=spy.mock.calls[2][1] as RequestInit;expect(req.method).toBe("POST");expect(req.headers).toMatchObject({Authorization:"Bearer aaaa.bbbb.cccc"});expect(String(req.body)).not.toContain(password);expect(String(req.body)).not.toContain(key);
  const recovered=await decryptLocalBackup(JSON.stringify(created.envelope),password);expect(recovered).toEqual(entries);
  const target=store({});expect(restoreOnlyMissing(previewMissing(recovered,target),target).restored).toBe(1);expect(target.getItem(key)).toBe(source.getItem(key));
  expect(restoreOnlyMissing(previewMissing(recovered,target),target).restored).toBe(0);expect(spy).toHaveBeenCalledTimes(4)
 },20000);
 it("rejects foreign-owner responses and stale sessions",async()=>{
  settings();const spy=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(session))).mockResolvedValueOnce(new Response(JSON.stringify([{id:other,user_id:other,slot:"primary",envelope:{}}]))).mockResolvedValueOnce(new Response(null,{status:204}));
  vi.stubGlobal("fetch",spy);await signIn("synthetic@example.org","test-password-123");await expect(readStagingVault(new AbortController().signal)).rejects.toThrow("ownership");await signOut();await expect(readStagingVault(new AbortController().signal)).rejects.toThrow();expect(spy).toHaveBeenCalledTimes(3)
 });
});
