import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4174"),offline=new URL(process.env.ZAKARIA_OFFLINE_BASE||"http://127.0.0.1:4173");
assert.equal(base.origin,"http://127.0.0.1:4174");assert.equal(offline.origin,"http://127.0.0.1:4173");
const host="https://xuibdmkeuuildziobylk.supabase.co",id="00000000-0000-4000-8000-000000000001",key="zakaria_portable_prayers_v1";
const ukDate=ms=>{const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(ms);const p=k=>parts.find(x=>x.type===k).value;return p("year")+"-"+p("month")+"-"+p("day")};
function fixture(mode){const now=Date.now(),stamp=new Date(now-(mode==="stale"?125000:100)).toISOString();return {serviceDate:ukDate(now),sourceLabel:"synthetic fixture",sourceUrl:mode==="foreign"?"https://example.invalid/":"https://www.zakariamasjid.org.uk/",evidenceKind:"parsed-public-website-table",mosqueApproval:mode==="approval"?"confirmed":"not-confirmed",verifiedAt:stamp,fetchedAt:stamp,fajr:"06:00",zuhr:"12:30",asr:"15:00",maghrib:"16:15",isha:"19:00",jumuah:mode==="jumuah"?"13:00":null}}
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
try{for(const width of [320,390,1280])for(const colorScheme of ["light","dark"]){
 const ctx=await browser.newContext({viewport:{width,height:900},colorScheme,reducedMotion:"reduce"});let mode="ok",calls=0,external=[],errors=[];
 try{
 await ctx.route("**/*",async r=>{
  const req=r.request(),u=new URL(req.url());if(u.origin===base.origin||u.origin===offline.origin||["data:","blob:"].includes(u.protocol))return r.continue();
  if(u.origin!==host){external.push(u.origin);return r.abort()}
  const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, accept"};
  const reply=(data,status=200)=>r.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(data)});
  if(req.method()==="OPTIONS")return r.fulfill({status:204,headers});
  if(u.pathname==="/auth/v1/token"&&req.method()==="POST")return reply({access_token:"aaaa.bbbb.cccc",expires_in:3600,user:{id,is_anonymous:false}});
  if(u.pathname==="/auth/v1/logout"&&req.method()==="POST")return r.fulfill({status:204,headers});
  if(u.pathname==="/functions/v1/zakaria-timetable-staging"&&req.method()==="GET"){calls++;check(req.headers().authorization==="Bearer aaaa.bbbb.cccc","current synthetic token");check(req.postData()===null,"read-only request");return reply(fixture(mode),mode==="offline"?503:200)}
  external.push(u.pathname);return reply({},403);
 });
 const page=await ctx.newPage();page.on("pageerror",e=>errors.push(String(e)));const panel=page.locator(".rc63-timetable-review");
 await page.goto(new URL("/salah",offline).href,{waitUntil:"networkidle"});check(await panel.count()===0,"default-off");check(calls===0,"no implicit requests");
 await page.goto(new URL("/salah",base).href,{waitUntil:"networkidle"});await panel.locator("summary").click();check(await panel.getByRole("button",{name:"Retrieve staging timetable evidence"}).count()===0,"guest cannot retrieve");
 await panel.getByRole("link",{name:"Sign in to the disposable staging account"}).click();await page.getByLabel("Email",{exact:true}).fill("a@example.invalid");await page.getByLabel("Password",{exact:true}).fill("synthetic-password-123");await page.getByRole("button",{name:"Sign in to staging",exact:true}).click();await page.getByText("Session: signed in to staging",{exact:true}).waitFor();
 const open=async()=>{await page.locator(".rc32-tool").getByRole("link",{name:"Home",exact:true}).click();await page.locator(".rc52-community-gateway").getByRole("link",{name:/Salaat & Jamaat/}).click();await panel.locator("summary").click()};
 await open();const before=await page.evaluate(k=>localStorage.getItem(k),key);
 await panel.getByRole("button",{name:"Retrieve staging timetable evidence"}).click();await panel.getByText("Unapproved evidence retrieved for review only.",{exact:true}).waitFor();check(await panel.getByRole("row").count()===6,"five congregation rows and header");
 await panel.getByRole("button",{name:"Prepare unapproved review handoff"}).click();check((await panel.getByLabel("Review handoff — copy for authorised review").inputValue()).includes("NOT AN APPROVED TIMETABLE"),"handoff warning");
 for(const [bad,message] of [["stale","Timetable evidence is stale or the clock differs."],["foreign","Unsupported timetable evidence."],["approval","Unsupported timetable evidence."],["jumuah","Unsupported timetable evidence."],["offline","Staging source unavailable. No times supplied."]]){
  mode=bad;await panel.getByRole("button",{name:"Retrieve staging timetable evidence"}).click();await panel.getByText(message,{exact:true}).waitFor();check(await panel.getByRole("table").count()===0,"invalid response hidden");check(await panel.getByLabel("Review handoff — copy for authorised review").count()===0,"old handoff cleared");
 }
 mode="ok";await panel.getByRole("button",{name:"Retrieve staging timetable evidence"}).click();await panel.getByRole("table").waitFor();await panel.getByRole("button",{name:"Clear timetable evidence"}).click();check(await panel.getByRole("table").count()===0,"clear removes evidence");
 check(await page.evaluate(k=>localStorage.getItem(k),key)===before,"prayer storage unchanged");check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"no horizontal overflow");check(calls===7,"explicit GET count");
 await page.locator(".rc32-tool").getByRole("link",{name:"Manage account",exact:true}).click();await page.getByRole("button",{name:"Sign out",exact:true}).click();await page.getByText("Signed out of this tab. Local study records were not deleted.",{exact:true}).waitFor();await open();check(await panel.getByRole("button",{name:"Retrieve staging timetable evidence"}).count()===0,"signed-out access blocked");check(external.length===0&&errors.length===0,"no actual network or page errors");
 console.log("passed",width,colorScheme);
 }finally{await ctx.close()}
}console.log(JSON.stringify({checks,failures:0,synthetic:true}))}finally{await browser.close()}
