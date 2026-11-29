/** RC44 production-preview acceptance. Disposable synthetic records only. */
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdirSync,writeFileSync} from "node:fs";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173");
assert.equal(base.origin,"http://127.0.0.1:4173","Acceptance is restricted to the local built preview.");
const routes=[
  {
    "id": "home",
    "path": "/"
  },
  {
    "id": "start-here",
    "path": "/start-here"
  },
  {
    "id": "chat",
    "path": "/ask"
  },
  {
    "id": "daily-deen",
    "path": "/daily-deen"
  },
  {
    "id": "quran-references",
    "path": "/quran-references"
  },
  {
    "id": "hadith-guide",
    "path": "/hadith-guide"
  },
  {
    "id": "duas",
    "path": "/duas"
  },
  {
    "id": "surah",
    "path": "/surah"
  },
  {
    "id": "explore",
    "path": "/explore"
  },
  {
    "id": "learning-goals",
    "path": "/learning-goals"
  },
  {
    "id": "activities",
    "path": "/activities"
  },
  {
    "id": "source-review",
    "path": "/source-review"
  },
  {
    "id": "deen-tools",
    "path": "/deen-tools"
  },
  {
    "id": "salah",
    "path": "/salah"
  },
  {
    "id": "jamaat",
    "path": "/jamaat"
  },
  {
    "id": "updates",
    "path": "/updates"
  },
  {
    "id": "visitor",
    "path": "/visitor"
  },
  {
    "id": "scholar",
    "path": "/scholar"
  },
  {
    "id": "journey",
    "path": "/journey"
  },
  {
    "id": "notebook",
    "path": "/notebook"
  },
  {
    "id": "account",
    "path": "/account"
  },
  {
    "id": "how-it-works",
    "path": "/how-it-works"
  },
  {
    "id": "help",
    "path": "/backup"
  },
  {
    "id": "about",
    "path": "/about"
  }
];
const extra=["/today","/revision","/progress","/my-progress","/roadmap","/tools","/legacy-fallback"];
const seed={"zakaria_revision_session_v1_hifz":JSON.stringify({version:1,done:[true,false,false],mins:[15,20,25]})};
const report={schema:1,commit:process.env.GITHUB_SHA||null,checks:0,failures:[],visits:[],blockedExternalOrigins:[],scope:"Built localhost preview, Chromium, synthetic data only"};
const blocked=new Set();
const out="test-results/rc44";mkdirSync(out,{recursive:true});
function check(condition,message){assert.ok(condition,message);report.checks++;}
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
try{
 for(const viewport of [{width:390,height:844},{width:768,height:1000},{width:1280,height:900}]){
  const context=await browser.newContext({viewport,reducedMotion:"reduce"});
  try{
   await context.route("**/*",async route=>{const url=new URL(route.request().url());if(url.origin===base.origin||["data:","blob:"].includes(url.protocol))return route.continue();blocked.add(url.origin);return route.abort()});
   const page=await context.newPage();let errors=[];
   page.on("pageerror",e=>errors.push(String(e).slice(0,500)));
   await page.addInitScript(values=>{for(const [key,value] of Object.entries(values))if(localStorage.getItem(key)===null)localStorage.setItem(key,value)},seed);
   const cases=[...routes.map(r=>({path:r.path,expected:r.path,kind:"canonical"})),...extra.map(path=>({path,expected:path,kind:"extra"})),...routes.map(r=>({path:"/#/tab/"+r.id,expected:r.path,kind:"legacy hash"})),{path:"/not-a-zakaria-route",expected:"/not-a-zakaria-route",kind:"404"}];
   for(const entry of cases){
    errors=[];
    try{
     const requested=new URL(entry.path,base),previous=new URL(page.url());
     const sameDocumentHash=entry.kind==="legacy hash"&&previous.origin===requested.origin&&previous.pathname===requested.pathname&&previous.search===requested.search&&previous.hash!==requested.hash;
     const response=await page.goto(requested.href,{waitUntil:"domcontentloaded",timeout:15000});
     check(response===null?sameDocumentHash:response.ok(),"Document failed: "+entry.path);
     await page.waitForFunction(expected=>location.pathname===expected.path&&(!expected.legacy||location.hash==="")&&document.querySelectorAll("main h1").length===1,{path:entry.expected,legacy:entry.kind==="legacy hash"},{timeout:10000});
     const main=page.getByRole("main");await main.waitFor({state:"visible"});
     check(await main.count()===1,"Expected one main landmark");
     check(await main.locator("h1").count()===1,"Expected one primary heading");
     const h=(await main.locator("h1").innerText()).trim();
     check(h.length>0,"Empty heading");
     await page.waitForFunction(() => document.title.endsWith(" | Zakaria AI — Dewsbury") || document.title === "Zakaria AI — Dewsbury");
     check((await page.title()).endsWith(" | Zakaria AI — Dewsbury") || (await page.title()) === "Zakaria AI — Dewsbury", "Route document title is missing the Zakaria AI identity");
     check((await page.title()) !== "Zakaria AI — Dewsbury" || entry.path === "/", "Non-home route retained the generic home tab title");
     check(entry.kind==="404"?h==="Page not found":h!=="Page not found","Incorrect route outcome");
     check(await main.locator("iframe").count()===0,"Unexpected embedded legacy application");
     check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Horizontal viewport overflow");
     check(await page.evaluate(key=>localStorage.getItem(key),Object.keys(seed)[0])===Object.values(seed)[0],"Read-only navigation altered saved study data");
     check(errors.length===0,"Uncaught browser error: "+errors.join("; "));
     report.visits.push({viewport:viewport.width,path:entry.path,kind:entry.kind,heading:h,result:"pass"});
    }catch(error){report.failures.push({viewport:viewport.width,path:entry.path,reason:String(error).slice(0,1000)});report.visits.push({viewport:viewport.width,path:entry.path,kind:entry.kind,result:"fail"});}
   }
   await page.goto(new URL("/?view=compact#/tab/home",base).href,{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>location.pathname==="/"&&location.search==="?view=compact"&&location.hash==="");
   check(true,"Legacy home query preserved");
   await page.goto(new URL("/revision",base).href,{waitUntil:"domcontentloaded"});
   await page.getByRole("button",{name:"Load saved study records"}).click();
   check((await page.locator("main").innerText()).includes("1 readable courses"),"Study studio did not read synthetic Hifz record");
   await page.getByRole("button",{name:"Generate study schedule"}).click();
   check(await page.getByRole("heading",{name:"Review your schedule"}).count()===1,"Study schedule not generated");
   check((await page.locator("main").innerText()).includes("45 of 45 unfinished minutes planned"),"Study workload mismatch");
   check(await page.evaluate(key=>localStorage.getItem(key),Object.keys(seed)[0])===Object.values(seed)[0],"Study studio modified saved record");
   await page.getByLabel("Day 1 available minutes").selectOption("0");
   check(await page.getByRole("heading",{name:"Review your schedule"}).count()===0,"Study settings did not invalidate old preview");
   await page.getByRole("button",{name:"Generate study schedule"}).click();
   check(await page.getByRole("heading",{name:"Review your schedule"}).count()===1,"Study regeneration failed");
   const other=await context.newPage();
   try{await other.goto(new URL("/revision",base).href,{waitUntil:"domcontentloaded"});await other.evaluate(key=>localStorage.setItem(key,JSON.stringify({version:1,done:[false,false,false],mins:[15,20,25]})),Object.keys(seed)[0]);
   await page.waitForFunction(()=>document.body.innerText.includes("Saved study data changed."));
   check(await page.getByRole("heading",{name:"Review your schedule"}).count()===0,"Cross-tab change retained stale preview");}
   finally{await other.close()}
   await page.evaluate(values=>{for(const [key,value] of Object.entries(values))localStorage.setItem(key,value)},seed);
   await page.goto(new URL("/source-review",base).href,{waitUntil:"domcontentloaded"});
   await page.getByText("Structured source review workspace",{exact:true}).click();
   await page.getByLabel("Claim or question",{exact:true}).fill("Synthetic source question");
   await page.getByLabel("Qur’an verse or range").fill("1:8");
   await page.getByRole("button",{name:"Add source review item"}).click();
   check((await page.locator("main").innerText()).includes("Reference is outside the surah or reversed"),"Invalid source range accepted");
   await page.getByLabel("Qur’an verse or range").fill("١:١-٧");
   await page.getByRole("button",{name:"Add source review item"}).click();
   check((await page.locator("main").innerText()).includes("1/12 items"),"Source item missing");
   await page.getByRole("button",{name:"Preview personal dossier"}).click();
   check((await page.locator("main").innerText()).includes("UNVERIFIED personal notes"),"Source export disclaimer absent");
   await page.reload({waitUntil:"domcontentloaded"});
   await page.getByText("Structured source review workspace",{exact:true}).click();
   check((await page.locator("main").innerText()).includes("0/12 items"),"Private source draft persisted unexpectedly");
   await page.goto(new URL("/salah",base).href,{waitUntil:"domcontentloaded"});
   const prayerKey="zakaria_portable_prayers_v1";
   const prayerTimes=["05:30","06:00","12:30","13:00","15:00","15:30","17:00","17:10","19:00","19:30","",""];
   const existingPrayer={mosque:"RC48 synthetic mosque",date:"2026-11-25",times:Array.from({length:6},(_,i)=>prayerTimes.slice(i*2,i*2+2))};
   const originalPrayer=JSON.stringify({version:1,rows:[existingPrayer],format:"24",favorite:""});
   await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:prayerKey,raw:originalPrayer});
   await page.reload({waitUntil:"domcontentloaded"});
   await page.getByText("Personal timetable batch and coverage studio",{exact:true}).click();
   const incoming=[["RC48 synthetic mosque","2026-11-25",...prayerTimes.map((v,i)=>i===1?"06:10":v)],["RC48 synthetic mosque","2026-11-26",...prayerTimes]].map(row=>row.join("\t")).join("\n");
   await page.getByLabel("Tab-separated personal timetable").fill(incoming);
   await page.getByRole("button",{name:"Preview timetable batch"}).click();
   check((await page.locator("main").innerText()).includes("1 new · 1 conflicts · 0 identical"),"Batch comparison failed");
   check(await page.evaluate(k=>localStorage.getItem(k),prayerKey)===originalPrayer,"Preview wrote records");
   page.once("dialog",d=>d.accept());
   await page.getByRole("button",{name:"Save missing timetable rows only"}).click();
   const updated=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),prayerKey);
   check(updated.rows.length===2&&JSON.stringify(updated.rows[0])===JSON.stringify(existingPrayer),"Batch overwrote prior timetable");
   await page.getByRole("button",{name:"Load saved coverage"}).click();
   await page.getByLabel("Coverage mosque").selectOption("RC48 synthetic mosque");
   await page.getByLabel("Coverage start date").fill("2026-11-25");
   check((await page.locator("main").innerText()).includes("2 complete · 0 partial · 5 missing"),"Coverage miscounted");
   await page.getByRole("button",{name:"Reload saved timetables"}).click();
   check((await page.locator("main").innerText()).includes("Saved personal timetables (2)"),"Editor did not reload batch");
   await page.evaluate(k=>localStorage.removeItem(k),prayerKey);
   await page.goto(new URL("/progress",base).href,{waitUntil:"domcontentloaded"});
   await page.getByRole("heading",{name:"Major release milestone path"}).waitFor({state:"visible",timeout:10000});
  check(await page.getByRole("heading",{name:"Major release milestone path"}).count()===1,"Release milestone path absent");
   check((await page.locator("main").innerText()).includes("87% → 90%")&&(await page.locator("main").innerText()).includes("22% → 50%"),"Target allocation absent");
   check(await page.getByRole("heading",{name:"RC49 staging security evidence"}).count()===1,"Staging evidence panel missing");
   await page.goto(new URL("/surah",base).href,{waitUntil:"domcontentloaded"});
   await page.getByText("Surah recognition practice · 342 exercises",{exact:true}).click();
   const practice=page.locator("details").filter({has:page.getByText("Surah recognition practice · 342 exercises",{exact:true})});
   check(await practice.count()===1,"Practice disclosure not unique");
   await practice.getByLabel("Surah range").selectOption("first");
   check(await practice.getByRole("heading",{name:"Question 1 of 30",exact:true}).count()===1,"First-30 scope failed");
   check(await practice.getByRole("button",{name:"Next surah question"}).isDisabled(),"Unanswered advance enabled");
   for(let i=0;i<30;i++){if(i===0)await practice.getByRole("button",{name:"Skip question"}).click();else await practice.getByRole("button",{name:String(i+1),exact:true}).click();await practice.getByRole("button",{name:"Next surah question"}).click();}
   check(await practice.getByRole("heading",{name:"Practice session complete"}).count()===1,"Finite round failed");
   check((await practice.innerText()).includes("29 correct")&&(await practice.innerText()).includes("1 skipped"),"Round counts incorrect");
   await practice.getByRole("button",{name:"Review missed questions"}).click();
   check(await practice.getByRole("heading",{name:"Review 1 of 1"}).count()===1,"Missed-only review failed");
   await practice.getByRole("button",{name:"1",exact:true}).click();
   await practice.getByRole("button",{name:"Next surah question"}).click();
   check(await practice.getByRole("button",{name:"Review missed questions"}).isDisabled(),"Perfect review did not finish");
   await page.reload({waitUntil:"domcontentloaded"});
   await page.getByText("Surah recognition practice · 342 exercises",{exact:true}).click();
   check(await practice.getByRole("heading",{name:"Question 1 of 114"}).count()===1,"Session persisted unexpectedly");
   check(await page.evaluate(key=>localStorage.getItem(key),Object.keys(seed)[0])===Object.values(seed)[0],"Practice modified saved study data");
   await page.screenshot({path:out+"/surah-"+viewport.width+".png",fullPage:true});
  }catch(error){report.failures.push({viewport:viewport.width,path:"practice interaction",reason:String(error).slice(0,1000)});}
  finally{await context.close();}
 }
}finally{await browser.close();report.blockedExternalOrigins=[...blocked].sort();writeFileSync(out+"/report.json",JSON.stringify(report,null,2));}
console.log(JSON.stringify({checks:report.checks,routeVisits:report.visits.length,failures:report.failures},null,2));
assert.equal(report.failures.length,0,"RC44 browser acceptance has failures; inspect report.json");
