
import {describe,it,expect,vi,afterEach} from "vitest";
import {liveProvider,ProviderNotConfiguredError} from "../../zakaria-ai/provider/live";
import {stagingConfig,stagingAuthEnabled,signIn,signOut,sessionStatus,register,cancelPendingAccountRequest} from "./stagingSession";
const base="https://xuibdmkeuuildziobylk.supabase.co",key="sb_publishable_mock_test_key";
afterEach(async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(null,{status:204})));try{await signOut()}catch{}vi.unstubAllGlobals();vi.unstubAllEnvs()});
describe("RC35 opt-in staging authentication",()=>{
 it("rejects implicit enablement, other hosts and privileged key forms",()=>{
  expect(stagingConfig(base,key,undefined)).toBeNull();
  expect(stagingConfig("https://other.supabase.co",key,"true")).toBeNull();
  expect(stagingConfig(base,"sb_secret_mock","true")).toBeNull();
  expect(stagingConfig(base,key,"true")).toEqual({base,key});
 });
 it("does not send any credentials when disabled",async()=>{
  const spy=vi.fn();vi.stubGlobal("fetch",spy);vi.stubEnv("VITE_ZAKARIA_STAGING_AUTH","false");
  expect(stagingAuthEnabled()).toBe(false);
  await expect(signIn("test@example.org","test-password-123")).rejects.toThrow();
  expect(spy).not.toHaveBeenCalled();
 });
 it("accepts only a nonanonymous session and clears it before remote logout",async()=>{
  vi.stubEnv("VITE_ZAKARIA_STAGING_AUTH","true");vi.stubEnv("VITE_SUPABASE_URL",base);vi.stubEnv("VITE_SUPABASE_ANON_KEY",key);
  const spy=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({access_token:"aaaa.bbbb.cccc",expires_in:3600,user:{id:"00000000-0000-4000-8000-000000000001",is_anonymous:false}}))).mockResolvedValueOnce(new Response(null,{status:204}));
  vi.stubGlobal("fetch",spy);
  await signIn("test@example.org","test-password-123");
  expect(sessionStatus()).toBe("signed-in");
  await expect(liveProvider.generate({message:"test"})).rejects.toThrow(ProviderNotConfiguredError);
  expect(spy).toHaveBeenCalledTimes(1);
  const pending=signOut();expect(sessionStatus()).toBe("signed-out");await pending;
  expect(spy.mock.calls[0][0]).toBe(base+"/auth/v1/token?grant_type=password");
  expect(spy.mock.calls[1][1]).toMatchObject({headers:{Authorization:"Bearer aaaa.bbbb.cccc"},redirect:"error",credentials:"omit"});
 });
});

it("rejects an oversized authentication response without establishing a session",async()=>{vi.stubEnv("VITE_ZAKARIA_STAGING_AUTH","true");vi.stubEnv("VITE_SUPABASE_URL",base);vi.stubEnv("VITE_SUPABASE_ANON_KEY",key);vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(new Response("{}".padEnd(96001))));await expect(signIn("test@example.org","test-password-123")).rejects.toThrow();expect(sessionStatus()).toBe("signed-out")});

it("rejects concurrent sign-in and ignores a late cancelled response",async()=>{
 vi.stubEnv("VITE_ZAKARIA_STAGING_AUTH","true");vi.stubEnv("VITE_SUPABASE_URL",base);vi.stubEnv("VITE_SUPABASE_ANON_KEY",key);
 let resolve!:(r:Response)=>void;
 const spy=vi.fn().mockImplementationOnce(()=>new Promise<Response>(r=>{resolve=r})).mockResolvedValueOnce(new Response(JSON.stringify({access_token:"dddd.eeee.ffff",expires_in:3600,user:{id:"00000000-0000-4000-8000-000000000002",is_anonymous:false}})));
 vi.stubGlobal("fetch",spy);
 const old=signIn("first@example.org","test-password-123");const rejected=expect(old).rejects.toThrow();
 await expect(register("other@example.org","test-password-123")).rejects.toThrow("already in progress");
 cancelPendingAccountRequest();expect((spy.mock.calls[0][1] as RequestInit).signal?.aborted).toBe(true);
 await signIn("second@example.org","test-password-123");
 resolve(new Response(JSON.stringify({access_token:"aaaa.bbbb.cccc",expires_in:3600,user:{id:"00000000-0000-4000-8000-000000000001",is_anonymous:false}})));
 await rejected;expect(sessionStatus()).toBe("signed-in");expect(spy).toHaveBeenCalledTimes(2);
});
