import {afterEach,describe,expect,it,vi} from "vitest";
import {generateChatReply} from "./sendPolicy";
import {signIn,signOut,stagingLiveAiAvailable} from "../rc35/stagingSession";
const base="https://xuibdmkeuuildziobylk.supabase.co",token="aaaaaa.bbbbbb.cccccc",id="00000000-0000-4000-8000-000000000001";
const settings=()=>{vi.stubEnv("VITE_ZAKARIA_STAGING_AUTH","true");vi.stubEnv("VITE_SUPABASE_URL",base);vi.stubEnv("VITE_SUPABASE_ANON_KEY","sb_publishable_fixture");vi.stubEnv("VITE_ZAKARIA_STAGING_LIVE_AI","true");vi.stubEnv("VITE_ZAKARIA_AI_FUNCTION","zakaria-ai-chat-staging")};
const session={access_token:token,expires_in:3600,user:{id,is_anonymous:false}};
const sig=()=>new AbortController().signal;
afterEach(async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(null,{status:204})));await signOut().catch(()=>{});vi.unstubAllEnvs();vi.unstubAllGlobals()});
describe("RC64 chat transmission policy — synthetic network only",()=>{
 it("keeps local questions local even during configured authenticated staging",async()=>{
  settings();const spy=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(session)));vi.stubGlobal("fetch",spy);await signIn("fixture@example.invalid","synthetic-password");expect(stagingLiveAiAvailable()).toBe(true);
  for(const question of ["Hello","How can I study?","2:255"])expect((await generateChatReply(question,"offline",sig())).mode).toBe("demo");
  expect(spy).toHaveBeenCalledTimes(1);
 });
 it("sends a single explicit current question, never history, with scoped token",async()=>{
  settings();const spy=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(session))).mockResolvedValueOnce(new Response(JSON.stringify({mode:"live",content:"Synthetic response only."})));vi.stubGlobal("fetch",spy);await signIn("fixture@example.invalid","synthetic-password");
  expect((await generateChatReply("Current question only","staging-live",sig())).mode).toBe("live");
  expect(spy.mock.calls[1][0]).toBe(base+"/functions/v1/zakaria-ai-chat-staging");
  const opts=spy.mock.calls[1][1] as RequestInit;expect(JSON.parse(String(opts.body))).toEqual({message:"Current question only",history:[]});expect(opts.headers).toMatchObject({Authorization:"Bearer "+token});expect(spy).toHaveBeenCalledTimes(2);
 });
 it("blocks guest or disabled live sends without network, refuses silent fallback",async()=>{
  settings();const spy=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(session))).mockResolvedValueOnce(new Response(JSON.stringify({mode:"not-configured",content:"unavailable"})));vi.stubGlobal("fetch",spy);
  await expect(generateChatReply("test","staging-live",sig())).rejects.toThrow("unavailable");expect(spy).not.toHaveBeenCalled();await signIn("fixture@example.invalid","synthetic-password");
  vi.stubEnv("VITE_ZAKARIA_STAGING_LIVE_AI","false");await expect(generateChatReply("test","staging-live",sig())).rejects.toThrow("unavailable");expect(spy).toHaveBeenCalledTimes(1);
  vi.stubEnv("VITE_ZAKARIA_STAGING_LIVE_AI","true");await expect(generateChatReply("test","staging-live",sig())).rejects.toThrow("Nothing was substituted");expect(spy).toHaveBeenCalledTimes(2);
 });
 it("cancellation prevents both modes before any request",async()=>{
  settings();const spy=vi.fn();vi.stubGlobal("fetch",spy);const c=new AbortController();c.abort();
  for(const mode of ["offline","staging-live"] as const)await expect(generateChatReply("test",mode,c.signal)).rejects.toThrow("cancelled");expect(spy).not.toHaveBeenCalled();
 });
});
