import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4174"),offline=new URL(process.env.ZAKARIA_OFFLINE_BASE||"http://127.0.0.1:4173");
assert.equal(base.origin,"http://127.0.0.1:4174");assert.equal(offline.origin,"http://127.0.0.1:4173");
const host="https://xuibdmkeuuildziobylk.supabase.co",token="aaaaaa.bbbbbb.cccccc",id="00000000-0000-4000-8000-000000000001";
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
const widths=process.env.ZAKARIA_BROWSER_WIDTH?[Number(process.env.ZAKARIA_BROWSER_WIDTH)]:[320,390,1280];
const modes=process.env.ZAKARIA_BROWSER_MODE?[process.env.ZAKARIA_BROWSER_MODE]:["light","dark"];
try{for(const width of widths)for(const colorScheme of modes){
 const ctx=await browser.newContext({viewport:{width,height:900},colorScheme,reducedMotion:"reduce"});let calls=[],external=[],errors=[],fail=false,confirm=false;
 try{
 await ctx.route("**/*",async r=>{
  const req=r.request(),u=new URL(req.url());if(u.origin===base.origin||u.origin===offline.origin||["data:","blob:"].includes(u.protocol))return r.continue();
  if(u.origin!==host){external.push(u.origin);return r.abort()}
  const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type"};
  const reply=(data,status=200)=>r.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(data)});
  if(req.method()==="OPTIONS")return r.fulfill({status:204,headers});
  if(u.pathname==="/auth/v1/token"&&req.method()==="POST")return reply({access_token:token,expires_in:3600,user:{id,is_anonymous:false}});
  if(u.pathname==="/auth/v1/logout"&&req.method()==="POST")return r.fulfill({status:204,headers});
  if(u.pathname==="/functions/v1/zakaria-ai-chat-staging"&&req.method()==="POST"){
   const body=req.postDataJSON();calls.push(body);check(req.headers().authorization==="Bearer "+token,"current token only");check(Object.keys(body).sort().join(",")==="history,message"&&Array.isArray(body.history)&&body.history.length===0,"single-question transport");return fail?reply({mode:"not-configured",content:"fixture unavailable"}):reply({mode:"live",content:"Synthetic response only."});
  }
  external.push(u.pathname);return reply({},403);
 });
 const page=await ctx.newPage();page.on("pageerror",e=>errors.push(String(e)));page.on("dialog",d=>confirm?d.accept():d.dismiss());
 const chat=page.locator(".chat-section"),send=chat.getByRole("button",{name:"Send message",exact:true}),live=chat.getByRole("button",{name:"Send this question to staging AI",exact:true}),input=chat.getByRole("textbox",{name:"Type your question",exact:true});
 await page.goto(new URL("/ask",offline).href,{waitUntil:"networkidle"});check(await live.count()===0,"default-off");await input.fill("Local fixture");await send.click();await chat.getByText("Prototype responses only — no verified live AI response.",{exact:true}).waitFor();check(calls.length===0,"offline send");
 await page.goto(new URL("/account",base).href,{waitUntil:"networkidle"});await page.getByLabel("Email",{exact:true}).fill("a@example.invalid");await page.getByLabel("Password",{exact:true}).fill("synthetic-password");await page.getByRole("button",{name:"Sign in to staging",exact:true}).click();await page.getByText("Session: signed in to staging",{exact:true}).waitFor();await page.locator(".rc32-tool").getByRole("link",{name:"Ask Zakaria AI",exact:true}).click();await page.waitForURL(/\/ask$/);await chat.waitFor({state:"visible",timeout:10000});await live.waitFor({state:"visible",timeout:10000});check(await live.isVisible(),"explicit live action available");
 await input.fill("Local private fixture not transmitted");await input.press("Enter");await chat.getByText("Prototype responses only — no verified live AI response.",{exact:true}).waitFor();check(calls.length===0,"Enter is local");
 await chat.locator(".chat-examples button").first().click();await chat.locator(".msg-loading").waitFor({state:"detached"});check(calls.length===0,"examples local");
 await input.fill("Explicit synthetic question");await live.click();check(calls.length===0,"declined live consent");check(await input.inputValue()==="Explicit synthetic question","decline preserves draft");
 confirm=true;await live.click();await chat.getByText("Synthetic response only.",{exact:true}).waitFor();check(calls.length===1&&calls[0].message==="Explicit synthetic question","explicit current question only");check(!JSON.stringify(calls).includes("Local private fixture"),"no local history transmitted");
 fail=true;await input.fill("Synthetic failure");await live.click();await chat.getByText("Staging AI is not configured. Nothing was substituted for a live answer.",{exact:false}).waitFor();check(calls.length===2,"one failed live call");
 confirm=false;await chat.getByRole("button",{name:"Retry last message"}).click();check(calls.length===2,"declined retry stays local");
 confirm=true;fail=false;await chat.getByRole("button",{name:"Retry last message"}).click();await chat.getByText("Synthetic response only.",{exact:true}).last().waitFor();await chat.locator(".msg-loading").waitFor({state:"detached"});check(calls.length===3&&calls[2].message==="Synthetic failure","explicit retry only");
 check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"no horizontal overflow");check(errors.length===0&&external.length===0,"no actual external requests or page errors");
 console.log("passed",width,colorScheme);
 }finally{await ctx.close()}
}console.log(JSON.stringify({checks,failures:0,synthetic:true}))}finally{await browser.close()}
