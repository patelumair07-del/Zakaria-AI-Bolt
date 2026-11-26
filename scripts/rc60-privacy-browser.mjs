import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173");
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
const key="zakaria_revision_session_v1_hifz",other="zakaria_revision_session_v1_alim",fixture=JSON.stringify({version:1,done:[false,false,false],mins:[15,15,15]});
try{for(const width of [320,390,1280])for(const mode of ["light","dark"]){
 const context=await browser.newContext({viewport:{width,height:900},colorScheme:mode,reducedMotion:"reduce"});
 try{
 const external=[],errors=[];await context.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin===base.origin||["data:","blob:"].includes(u.protocol))return r.continue();external.push(u.origin);return r.abort()});
 const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));await page.goto(new URL("/account",base).href,{waitUntil:"networkidle"});
 await page.evaluate(({key,other,fixture})=>{localStorage.setItem(key,fixture);localStorage.setItem(other,fixture);localStorage.setItem("rc60-unrelated-fixture","keep")},{key,other,fixture});
 const panel=page.locator(".rc60-privacy-controls");await panel.locator("summary").click();
 await panel.getByLabel("Local record to remove").selectOption(key);await panel.getByRole("button",{name:"Inspect selected local record"}).click();
 const remove=panel.getByRole("button",{name:"Remove selected local record"});
 check(await remove.isDisabled(),"no implicit confirmation");await panel.getByLabel("Type REMOVE to confirm").fill("REMOVE");check(await remove.isDisabled(),"acknowledgement required");
 await panel.getByRole("button",{name:"Cancel removal"}).click();check(await page.evaluate(k=>localStorage.getItem(k),key)===fixture,"cancel retains value");
 await panel.getByRole("button",{name:"Inspect selected local record"}).click();const second=await context.newPage();await second.goto(new URL("/account",base).href);await second.evaluate(k=>localStorage.setItem(k,"newer-synthetic-value"),key);
 await panel.getByText("Record changed in another tab. Inspect it again.",{exact:true}).waitFor();check(await remove.count()===0,"cross-tab invalidation");check(await page.evaluate(k=>localStorage.getItem(k),key)==="newer-synthetic-value","newer value kept");await second.close();
 await panel.getByRole("button",{name:"Inspect selected local record"}).click();await panel.getByRole("checkbox").check();await panel.getByLabel("Type REMOVE to confirm").fill("REMOVE");await remove.click();
 check(await page.evaluate(k=>localStorage.getItem(k),key)===null,"selected value removed");check(await page.evaluate(k=>localStorage.getItem(k),other)===fixture,"other record retained");check(await page.evaluate(()=>localStorage.getItem("rc60-unrelated-fixture"))==="keep","unknown record retained");
 check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"no horizontal overflow");check(external.length===0&&errors.length===0,"no external calls or page errors");
 }finally{await context.close()}
}console.log(JSON.stringify({checks,failures:0}))}finally{await browser.close()}
