import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173");
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
try{for(const width of [320,390,1280])for(const mode of ["light","dark"]){
 const context=await browser.newContext({viewport:{width,height:900},colorScheme:mode,reducedMotion:"reduce"});
 try{
 const page=await context.newPage(),external=[],errors=[];page.on("pageerror",e=>errors.push(String(e)));await context.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin===base.origin||["data:","blob:"].includes(u.protocol))return r.continue();external.push(u.origin);return r.abort()});
 await page.goto(new URL("/ask",base).href,{waitUntil:"networkidle"});
 const local=page.locator(".rc53-local-guide:not(.rc57-source-assistant)");await local.locator("summary").click();
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 const input=local.getByLabel("Website question");await input.fill("نماز کا وقت");await local.getByRole("button",{name:"Find website sources"}).click();
 check(await local.getByRole("link",{name:"Open website: Salaat timetable"}).count()===1,"Urdu lookup");
 check(await input.inputValue()==="","question discarded");
 check(await page.getByRole("log",{name:"Chat messages"}).count()===0,"not in chat history");
 await local.getByRole("button",{name:"Hifz and Madrasah admissions"}).click();
 check(await local.getByRole("link",{name:"Open website: Zakaria Madrasah"}).count()===1,"quick prompt");
 await input.fill("unrelated random subject");await local.getByRole("button",{name:"Find website sources"}).click();
 check(await local.getByRole("status").innerText().then(t=>t.includes("couldn't identify")),"unknown guidance");
 check(await local.getByRole("link").count()===2,"fallback links");
 await local.getByRole("button",{name:"Clear website guide"}).click();
 check(await local.locator(".rc53-guide-result").count()===0,"clear");
 check(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))===before,"no local storage writes");
 check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"no overflow");
 check(external.length===0,"no external requests");check(errors.length===0,"no page errors");
 }finally{await context.close()}
}console.log(JSON.stringify({checks,failures:0}))}finally{await browser.close()}
