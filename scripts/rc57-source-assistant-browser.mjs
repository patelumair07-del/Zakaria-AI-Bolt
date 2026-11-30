import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173");
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
try{for(const width of [320,390,1280])for(const mode of ["light","dark"]){
 const context=await browser.newContext({viewport:{width,height:900},colorScheme:mode,reducedMotion:"reduce"});
 try{
 const external=[],errors=[];await context.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin===base.origin||["data:","blob:"].includes(u.protocol))return r.continue();external.push(u.origin);return r.abort()});
 const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));await page.goto(new URL("/ask",base).href,{waitUntil:"networkidle"});
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 const a=page.locator(".rc57-source-assistant");await a.locator("summary").click();
 const input=a.getByLabel("Private source question or reference"),task=a.getByLabel("Source task"),find=a.getByRole("button",{name:"Find source evidence"});
 await input.fill("What is prayer?");await find.click();check((await a.innerText()).includes("No approved matching source"),"empty corpus");check(await a.getByRole("link",{name:"Prepare a scholar question"}).count()===1,"scholar handoff");
 await task.selectOption("quran");await input.fill("١:١،2:255");await find.click();check(await a.getByRole("link",{name:"Open Qur’an reference 1:1",exact:true}).getAttribute("href")==="https://quran.com/1/1","first ref");check(await a.getByRole("link",{name:"Open Qur’an reference 2:255",exact:true}).count()===1,"second ref");
 await a.getByRole("button",{name:"Prepare private source report"}).click();check((await a.getByLabel("Source report (plaintext; copy manually)").inputValue()).includes("Reference navigation only: 2:255"),"report");
 await input.fill("1:1,2:287");await find.click();check((await a.innerText()).includes("no partial set was accepted"),"atomic invalid");check(await a.locator("a[href^='https://quran.com/']").count()===0,"no partial link");
 await task.selectOption("website");await input.fill("Where is the Salaat timetable?");await find.click();check(await a.getByRole("link",{name:"Salaat timetable",exact:true}).count()===1,"directory link");
 await task.selectOption("study");await input.fill("Hifz revision");await find.click();check(await a.getByRole("link",{name:"Learning Goals · Hifz and Madrasah"}).getAttribute("href")==="/learning-goals","study link");check(await a.getByRole("link",{name:"Personal revision calendar"}).count()===1,"planner");
 await a.getByRole("button",{name:"Clear source assistant"}).click();check(await input.inputValue()==="","clear");
 check(await page.getByLabel("Type your question",{exact:true}).inputValue()==="","live composer unchanged");
 check(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))===before,"no persistence");check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"no horizontal overflow");check(external.length===0&&errors.length===0,"no external requests or page errors");
 }finally{await context.close()}
}console.log(JSON.stringify({checks,failures:0}))}finally{await browser.close()}
