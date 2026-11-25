import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173");
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
try{for(const width of [320,390,1280])for(const mode of ["light","dark"]){
 const context=await browser.newContext({viewport:{width,height:900},colorScheme:mode,reducedMotion:"reduce"});
 try{
 const external=[],errors=[];await context.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin===base.origin||["data:","blob:"].includes(u.protocol))return r.continue();external.push(u.origin);return r.abort()});
 const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));await page.goto(new URL("/learning-goals",base).href,{waitUntil:"networkidle"});
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 const w=page.locator(".rc54-workshop"),p=page.locator(".rc55-portfolio"),t=page.locator(".rc58-portfolio-tools");
 await w.locator("summary").click();await w.getByRole("button",{name:"Start personal review round"}).click();await w.getByLabel("Review outcome for 1:1",{exact:true}).selectOption("teacher");await w.getByLabel("Review outcome for 1:2",{exact:true}).selectOption("repeat");await w.getByRole("button",{name:"Add review to portfolio"}).click();
 await p.locator("summary").first().click();await t.locator("summary").first().click();
 await t.getByLabel("Available practice minutes").selectOption("5");check((await t.innerText()).includes("1 teacher questions"),"teacher queue");check((await t.innerText()).includes("5/5 minutes planned"),"budget");
 await t.getByLabel("Portfolio passphrase",{exact:true}).fill("browser-synthetic-passphrase");await t.getByLabel("Repeat portfolio passphrase").fill("browser-synthetic-passphrase");await t.getByRole("button",{name:"Encrypt portfolio text"}).click();
 const ciphertext=t.getByLabel("Encrypted portfolio text (copy manually)");await ciphertext.waitFor();const raw=await ciphertext.inputValue();check(JSON.parse(raw).format==="zakaria-ai-encrypted-review-portfolio","encrypted format");
 await t.getByLabel("Paste encrypted portfolio text").fill(raw);await t.getByLabel("Unlock portfolio passphrase").fill("incorrect-test-passphrase");await t.getByRole("button",{name:"Decrypt and validate portfolio"}).click();await t.getByText("Wrong passphrase or modified portfolio. No records changed.",{exact:true}).waitFor();check(await t.getByRole("button",{name:"Replace temporary portfolio"}).count()===0,"wrong password");
 await t.getByLabel("Unlock portfolio passphrase").fill("browser-synthetic-passphrase");await t.getByRole("button",{name:"Decrypt and validate portfolio"}).click();await t.getByText("1 validated snapshots. No changes applied.",{exact:true}).waitFor();page.once("dialog",d=>d.accept());await t.getByRole("button",{name:"Replace temporary portfolio"}).click();
 check((await p.innerText()).includes("1/12 rounds"),"validated import");check(await t.getByLabel("Paste encrypted portfolio text").inputValue()==="","cleared encrypted input");
 check(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))===before,"no persistence");check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"no overflow");check(external.length===0&&errors.length===0,"no external requests or page errors");
 }finally{await context.close()}
}console.log(JSON.stringify({checks,failures:0}))}finally{await browser.close()}
