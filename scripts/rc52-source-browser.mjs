import {chromium} from "playwright";
import assert from "node:assert/strict";
import {SOURCE_DIRECTORY,safeSourceUrl} from "../src/features/rc52/websiteSources.mjs";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173");
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0,visits=0;const check=(v,m)=>{assert.ok(v,m);checks++};
check(safeSourceUrl("https://rbhs.org.uk/"),"allowlisted Rida Boys primary source");
check(safeSourceUrl("https://rghs.org.uk/"),"allowlisted Rida Girls primary source");
check(!safeSourceUrl("http://rbhs.org.uk/"),"reject insecure HTTP");
check(!safeSourceUrl("https://rbhs.org.uk.attacker.example/"),"reject deceptive hostname");
check(!safeSourceUrl("https://example.org/"),"reject unregistered external host");
check(!safeSourceUrl("https://rbhs.org.uk/?redirect=https://example.org"),"reject query-bearing unregistered URL");
check(!safeSourceUrl("javascript:alert(1)"),"reject non-HTTPS scheme");
try{
 for(const width of [320,390,1280])for(const mode of ["light","dark"]){
  const context=await browser.newContext({viewport:{width,height:900},colorScheme:mode,reducedMotion:"reduce"});
  try{
   const external=[],errors=[];
   await context.route("**/*",async r=>{const u=new URL(r.request().url());if(u.origin===base.origin||["data:","blob:"].includes(u.protocol))return r.continue();external.push(u.origin);return r.abort()});
   const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));
   await page.addInitScript(m=>localStorage.setItem("zakaria.theme",m),mode);
   await page.goto(new URL("/",base).href,{waitUntil:"networkidle"});visits++;
   const gateway=page.locator(".rc104-community-card");
   check(await gateway.count()===1,"community purpose card");
   await gateway.getByRole("link",{name:"Browse community sources"}).click();
   await page.waitForURL(/\/updates$/);visits++;
   const directory=page.locator(".rc52-source-directory");
   await directory.getByText("Public community source directory",{exact:true}).click();
   const snapshot=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
   check(await directory.locator("li").count()===11,"complete directory including Rida schools");
   const links=await directory.locator("li a").evaluateAll(a=>a.map(x=>({url:x.getAttribute("href"),target:x.getAttribute("target"),rel:x.getAttribute("rel")})));
   for(const link of links){check(safeSourceUrl(link.url),"exact source URL");check(link.target==="_blank"&&link.rel.includes("noopener")&&link.rel.includes("noreferrer"),"external link safety")}
   check(links.length===SOURCE_DIRECTORY.length,"source count");
   await directory.getByLabel("Website source category").selectOption("Education");
   check(await directory.locator("li").count()===6,"education filter including both Rida schools");
   await directory.getByLabel("Search main website sources").fill("SANATAYN");
   check(await directory.locator("li").count()===1,"alias");
   check(await directory.locator("li").innerText().then(t=>t.includes("Sanatain")),"correct alias result");
   await directory.getByLabel("Search main website sources").fill("rida");
   check(await directory.locator("li").count()===2,"Rida school source search");
   check(await directory.locator("li").filter({hasText:"Rida Boys High School"}).innerText().then(v=>v.includes("2026-11-29")),"Rida Boys source review date");
   check(await directory.locator("li").filter({hasText:"Rida Girls High School"}).innerText().then(v=>v.includes("2026-11-29")),"Rida Girls source review date");
   const ridaLinks=await directory.locator("li a").evaluateAll(a=>a.map(x=>x.getAttribute("href")));
   check(ridaLinks.includes("https://rbhs.org.uk/")&&ridaLinks.includes("https://rghs.org.uk/"),"Rida source URLs missing");
   await directory.getByLabel("Search main website sources").fill("unmatched-123");
   check(await directory.locator("li").count()===0,"empty result");
   check(await directory.getByText("No matching website sources. Try a different search.").count()===1,"empty state");
   await directory.getByRole("button",{name:"Reset website source search"}).click();
   check(await directory.locator("li").count()===11,"reset filters");
   check(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))===snapshot,"search changed local records");
   check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"horizontal overflow");
   check(external.length===0,"unexpected external requests");
   check(errors.length===0,"page errors "+errors.join(";"));
  }finally{await context.close()}
 }
 console.log(JSON.stringify({checks,visits,failures:0}));
}finally{await browser.close()}
