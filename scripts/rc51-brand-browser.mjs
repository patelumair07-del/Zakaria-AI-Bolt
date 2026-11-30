import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173");
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0,visits=0;const check=(v,m)=>{assert.ok(v,m);checks++};
try{
 for(const width of [320,390,768,1280])for(const mode of ["light","dark"]){
 const context=await browser.newContext({viewport:{width,height:900},colorScheme:mode,reducedMotion:"reduce"});
 try{
 const remote=new Set(),errors=[];await context.route("**/*",async r=>{const u=new URL(r.request().url());if(u.origin===base.origin||["data:","blob:"].includes(u.protocol))return r.continue();remote.add(u.origin);return r.abort()});
 const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));
 await page.addInitScript(m=>{localStorage.setItem("zakaria.theme",m)},mode);
 for(const route of ["/","/ask","/learning-goals","/salah","/progress"]){
 await page.goto(new URL(route,base).href,{waitUntil:"networkidle"});visits++;
 check(await page.locator("main h1").count()===1,route+" heading");
 check(await page.evaluate(m=>m==="dark"?document.documentElement.dataset.theme==="dark":!document.documentElement.hasAttribute("data-theme"),mode),"theme");
 check(await page.locator(".header-logo svg").count()===1,"brand mark");
 check(await page.locator(".footer-disclaimer").innerText().then(t=>t.includes("Not officially endorsed")),"disclaimer");
 check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+" horizontal overflow "+width+" "+mode);
 if(route==="/"){check(await page.locator(".rc52-community-gateway").count()===1,"community gateway");check(await page.locator(".zakaria-greeting").getAttribute("dir")==="rtl","Arabic direction");check(await page.locator(".hero h1").innerText()==="A place to begin","hero");}
 if(route==="/"){check(await page.locator(".header").evaluate(e=>getComputedStyle(e).backgroundColor)==="rgb(21, 17, 14)","website-inspired header");} if(route==="/ask")check(await page.locator(".zakaria-chat-identity").count()===1,"chat brand");
 if(route==="/progress"){const expected=mode==="dark"?"rgb(33, 28, 23)":"rgb(255, 255, 255)";check(await page.locator(".rc32-score").first().evaluate(e=>getComputedStyle(e).backgroundColor)===expected,"score surface");}
 }
 check(remote.size===0,"Unexpected external requests: "+[...remote]);check(errors.length===0,"Page errors: "+errors.join(";"));
 // Directly exercise the user-visible theme toggle, preserving the existing storage key.
 const next=mode==="dark"?"light":"dark";await page.getByRole("button",{name:mode==="dark"?"Switch to light mode":"Switch to dark mode"}).click();
 check(await page.evaluate(()=>localStorage.getItem("zakaria.theme"))===next,"theme preference");
 }finally{await context.close()}
 }
 console.log(JSON.stringify({checks,visits,failures:0}));
}finally{await browser.close()}
