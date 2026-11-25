import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173");
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
try{for(const width of [320,390,1280])for(const mode of ["light","dark"]){
 const context=await browser.newContext({viewport:{width,height:900},colorScheme:mode,reducedMotion:"reduce"});
 try{
 const external=[],errors=[];await context.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin===base.origin||["data:","blob:"].includes(u.protocol))return r.continue();external.push(u.origin);return r.abort()});
 const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));
 await page.goto(new URL("/learning-goals",base).href,{waitUntil:"networkidle"});
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 const w=page.locator(".rc54-workshop");await w.locator("summary").click();
 await w.getByLabel("Review surah").selectOption("2");await w.getByLabel("Review last ayah").fill("31");await w.getByRole("button",{name:"Start personal review round"}).click();
 check((await w.innerText()).includes("up to 30 ayahs"),"range cap");
 await w.getByLabel("Review last ayah").fill("7");await w.getByRole("button",{name:"Start personal review round"}).click();
 check(await w.getByRole("link",{name:"Open review portion reference"}).getAttribute("href")==="https://quran.com/2/1-7","reference");
 await w.getByLabel("Review outcome for 2:1",{exact:true}).selectOption("teacher");
 await w.getByLabel("Review outcome for 2:2",{exact:true}).selectOption("repeat");
 await w.getByRole("button",{name:"Next review page"}).click();
 await w.getByLabel("Review outcome for 2:7",{exact:true}).selectOption("independent");
 check((await w.innerText()).includes("3 of 7 reviewed"),"review count");
 check(await w.locator(".rc54-priority li").first().innerText()==="2:1 — Ask my teacher","teacher priority");
 check(await w.locator(".rc54-priority li").count()===6,"focus count");
 await w.getByRole("button",{name:"Go to next follow-up"}).click();check(await w.getByLabel("Review outcome for 2:1",{exact:true}).evaluate(el=>el===document.activeElement),"focus teacher item across pages");
 await w.getByRole("button",{name:"Go to next follow-up"}).click();check(await w.getByLabel("Review outcome for 2:2",{exact:true}).evaluate(el=>el===document.activeElement),"next focus item");
 await w.getByRole("button",{name:"Prepare personal reflection"}).click();
 check((await w.getByLabel("Personal reflection text (copy manually)").inputValue()).includes("2:7 — Reviewed independently"),"reflection");
 page.once("dialog",d=>d.dismiss());await w.getByRole("button",{name:"Clear review round"}).click();
 check(await w.locator(".rc54-review-rows").count()===1,"cancel clear");
 page.once("dialog",d=>d.accept());await w.getByRole("button",{name:"Clear review round"}).click();
 check(await w.locator(".rc54-review-rows").count()===0,"clear");
 await page.getByRole("button",{name:"Alimiyyah",exact:true}).click();await w.locator("summary").click();
 await w.getByRole("button",{name:"Start personal review round"}).click();
 check(await w.locator(".rc54-review-rows select").count()===3,"course tasks");
 await w.getByLabel("Review outcome for Review assigned lesson").selectOption("prompted");
 check((await w.innerText()).includes("1 of 3 reviewed"),"course reflection");
 check(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))===before,"no persisted changes");
 check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"no overflow");
 check(external.length===0&&errors.length===0,"no outside requests or page errors");
 }finally{await context.close()}
}console.log(JSON.stringify({checks,failures:0}))}finally{await browser.close()}
