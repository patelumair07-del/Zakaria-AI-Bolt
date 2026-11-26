import {afterEach,describe,expect,it,vi} from "vitest";
import {readStagingTimetable,stagingTimetableEnabled,signIn,signOut} from "../rc35/stagingSession";
import {londonDate} from "./timetableReview.mjs";
const base="https://xuibdmkeuuildziobylk.supabase.co",id="00000000-0000-4000-8000-000000000001";
const session={access_token:"aaaa.bbbb.cccc",expires_in:3600,user:{id,is_anonymous:false}};
function settings(){vi.stubEnv("VITE_ZAKARIA_STAGING_AUTH","true");vi.stubEnv("VITE_SUPABASE_URL",base);vi.stubEnv("VITE_SUPABASE_ANON_KEY","sb_publishable_fixture");vi.stubEnv("VITE_ZAKARIA_STAGING_TIMETABLE","true")}
function fixture(){const now=Date.now(),stamp=new Date(now).toISOString();return {serviceDate:londonDate(now),sourceLabel:"fixture",sourceUrl:"https://www.zakariamasjid.org.uk/",evidenceKind:"parsed-public-website-table",mosqueApproval:"not-confirmed",verifiedAt:stamp,fetchedAt:stamp,fajr:"06:00",zuhr:"12:30",asr:"15:00",maghrib:"16:15",isha:"19:00",jumuah:null}}
const signal=()=>new AbortController().signal;
afterEach(async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(null,{status:204})));await signOut().catch(()=>{});vi.unstubAllEnvs();vi.unstubAllGlobals()});
describe("RC63 timetable: actual session and bounded response reader, synthetic transport",()=>{
 it("requires explicit opt-in and authenticated session without network traffic",async()=>{
  settings();const spy=vi.fn();vi.stubGlobal("fetch",spy);expect(stagingTimetableEnabled()).toBe(true);await expect(readStagingTimetable(signal())).rejects.toThrow();vi.stubEnv("VITE_ZAKARIA_STAGING_TIMETABLE","false");expect(stagingTimetableEnabled()).toBe(false);await expect(readStagingTimetable(signal())).rejects.toThrow();expect(spy).not.toHaveBeenCalled();
 });
 it("fetches only fixed authenticated GET and clears availability on sign-out",async()=>{
  settings();const spy=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(session))).mockResolvedValueOnce(new Response(JSON.stringify(fixture()))).mockResolvedValueOnce(new Response(null,{status:204}));
  vi.stubGlobal("fetch",spy);await signIn("synthetic@example.invalid","test-password-123");
  const result=await readStagingTimetable(signal());expect(result.approval).toBe("not-confirmed");expect(result.rows).toHaveLength(5);expect(spy.mock.calls[1][0]).toBe(base+"/functions/v1/zakaria-timetable-staging");
  expect(spy.mock.calls[1][1]).toMatchObject({method:"GET",credentials:"omit",redirect:"error",headers:{Authorization:"Bearer aaaa.bbbb.cccc"}});
  await signOut();await expect(readStagingTimetable(signal())).rejects.toThrow();expect(spy).toHaveBeenCalledTimes(3);
 });
 it("rejects oversized and purported approved data",async()=>{
  settings();const spy=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(session))).mockResolvedValueOnce(new Response("{}".padEnd(16001))).mockResolvedValueOnce(new Response(JSON.stringify({...fixture(),mosqueApproval:"confirmed"})));
  vi.stubGlobal("fetch",spy);await signIn("synthetic@example.invalid","test-password-123");await expect(readStagingTimetable(signal())).rejects.toThrow();await expect(readStagingTimetable(signal())).rejects.toThrow("Unsupported timetable evidence");
 });
});
