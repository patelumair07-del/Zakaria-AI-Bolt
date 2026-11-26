import assert from "node:assert/strict";
import {test} from "node:test";
import {reviewSnapshot,londonDate,isCurrentSnapshot,fetchReviewSnapshot,reviewHandoff,MAX_AGE} from "../src/features/rc63/timetableReview.mjs";
const now=Date.parse("2026-11-26T12:00:00.000Z");
const raw={serviceDate:"2026-11-26",sourceLabel:"fixture",sourceUrl:"https://www.zakariamasjid.org.uk/",evidenceKind:"parsed-public-website-table",mosqueApproval:"not-confirmed",verifiedAt:new Date(now-1000).toISOString(),fetchedAt:new Date(now-1000).toISOString(),fajr:"06:00",zuhr:"12:30",asr:"15:00",maghrib:"16:15",isha:"19:00",jumuah:null};
const config={base:"https://xuibdmkeuuildziobylk.supabase.co",key:"sb_publishable_fixture",token:"aaaa.bbbb.cccc",current:()=>true};
const sig=()=>new AbortController().signal,read=r=>r.json();
test("exact deployed reply contract and safe handoff",()=>{
 const snap=reviewSnapshot(raw,now);assert.equal(snap.rows.length,5);assert.equal(snap.approval,"not-confirmed");assert.equal(snap.expiresAt,now-1000+MAX_AGE);assert.equal(isCurrentSnapshot(snap,now),true);assert.equal(isCurrentSnapshot(snap,snap.expiresAt+1),false);assert.match(reviewHandoff(snap,now),/NOT AN APPROVED TIMETABLE/);assert.throws(()=>reviewHandoff(snap,snap.expiresAt+1));
 for(const patch of [{expiresAt:now+999999},{approval:"confirmed"},{sourceUrl:"https://evil.example/"},{rows:[]},{rows:[...snap.rows].reverse()}]){assert.equal(isCurrentSnapshot({...snap,...patch},now),false);assert.throws(()=>reviewHandoff({...snap,...patch},now));}
 for(const k of Object.keys(raw)){const bad={...raw};delete bad[k];assert.throws(()=>reviewSnapshot(bad,now))}
 for(const patch of [{mosqueApproval:"confirmed"},{evidenceKind:"official"},{sourceUrl:"https://evil.example/"},{jumuah:"13:00"},{fajr:"6:00"},{asr:"12:00"},{isha:"24:00"},{serviceDate:"2026-11-25"},{sourceLabel:42},{verifiedAt:"bad"},{extra:"x"}])assert.throws(()=>reviewSnapshot({...raw,...patch},now))
});
test("date boundaries, UK clock and freshness",()=>{
 assert.equal(londonDate(Date.parse("2026-07-01T23:30:00Z")),"2026-07-02");
 assert.equal(londonDate(Date.parse("2026-11-01T23:30:00Z")),"2026-11-01");
 for(let i=-10;i<=150;i++){const stamp=new Date(now-i*1000).toISOString(),v={...raw,verifiedAt:stamp,fetchedAt:stamp};if(i>=0&&i<=120)assert.doesNotThrow(()=>reviewSnapshot(v,now));else assert.throws(()=>reviewSnapshot(v,now))}
 const spring=Date.parse("2027-03-28T07:00:00.000Z"),stamp=new Date(spring).toISOString();
 assert.throws(()=>reviewSnapshot({...raw,serviceDate:"2027-03-28",verifiedAt:stamp,fetchedAt:stamp,fajr:"01:30"},spring));
 const midnight=Date.parse("2026-07-01T23:00:01.000Z"),prev=new Date(midnight-2000).toISOString();assert.throws(()=>reviewSnapshot({...raw,serviceDate:"2026-07-02",verifiedAt:prev,fetchedAt:prev},midnight));
});
test("authenticated read-only transport and isolation",async()=>{
 const calls=[];const result=await fetchReviewSnapshot(config,read,sig(),async(url,init)=>{calls.push([url,init]);return new Response(JSON.stringify(raw))},()=>now);
 assert.equal(result.rows.length,5);assert.equal(calls.length,1);assert.equal(calls[0][0],config.base+"/functions/v1/zakaria-timetable-staging");assert.equal(calls[0][1].method,"GET");assert.equal(calls[0][1].body,undefined);assert.equal(calls[0][1].redirect,"error");assert.equal(calls[0][1].credentials,"omit");assert.equal(calls[0][1].cache,"no-store");
 let current=true;await assert.rejects(fetchReviewSnapshot({...config,current:()=>current},read,sig(),async()=>{current=false;return new Response(JSON.stringify(raw))},()=>now),/session changed/);
 await assert.rejects(fetchReviewSnapshot(config,read,sig(),async()=>new Response(null,{status:503}),()=>now),/unavailable/);
 const a=new AbortController();a.abort();await assert.rejects(fetchReviewSnapshot(config,read,a.signal,async()=>{throw Error("unexpected network")},()=>now),/session changed/);
 for(const patch of [{base:"https://other.example"},{key:"sb_secret_fixture"},{token:"bad"}])await assert.rejects(fetchReviewSnapshot({...config,...patch},read,sig(),async()=>{throw Error("unexpected network")},()=>now),/unavailable/);
});
