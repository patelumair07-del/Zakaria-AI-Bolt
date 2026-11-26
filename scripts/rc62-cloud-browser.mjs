import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4174");
const disabled=new URL(process.env.ZAKARIA_OFFLINE_BASE||"http://127.0.0.1:4173");
assert.equal(base.origin,"http://127.0.0.1:4174","Synthetic acceptance is loopback-only.");
assert.equal(disabled.origin,"http://127.0.0.1:4173","Offline acceptance is loopback-only.");
const host="https://xuibdmkeuuildziobylk.supabase.co";
const A="00000000-0000-4000-8000-000000000001",B="00000000-0000-4000-8000-000000000002",ROW="00000000-0000-4000-8000-000000000003";
const key="zakaria_revision_session_v1_hifz",fixture=JSON.stringify({version:1,done:[true,false,false],mins:[15,15,15]}),pass="synthetic-vault-passphrase";
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
try{for(const width of [320,390,1280])for(const mode of ["light","dark"]){
 const context=await browser.newContext({viewport:{width,height:900},colorScheme:mode,reducedMotion:"reduce"});
 const rows=new Map(),requests=[],external=[],errors=[];
 let foreign=false;
 try{
 await context.route("**/*",async r=>{
  const req=r.request(),u=new URL(req.url());
  if(u.origin===base.origin||u.origin===disabled.origin||["data:","blob:"].includes(u.protocol))return r.continue();
  if(u.origin!==host){external.push(u.origin);return r.abort()}
  const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, prefer"};
  const reply=(data,status=200)=>r.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(data)});
  if(req.method()==="OPTIONS")return r.fulfill({status:204,headers});
  requests.push({path:u.pathname,method:req.method()});
  if(u.pathname==="/auth/v1/token"){
   const body=req.postDataJSON(),id=body.email==="a@example.invalid"?A:B;
   return reply({access_token:id===A?"aaaa.bbbb.cccc":"dddd.eeee.ffff",expires_in:3600,user:{id,is_anonymous:false}});
  }
  if(u.pathname==="/auth/v1/logout")return r.fulfill({status:204,headers});
  if(u.pathname!=="/rest/v1/zakaria_encrypted_vaults"){external.push(u.pathname);return reply({},403)}
  const token=req.headers().authorization,id=token==="Bearer aaaa.bbbb.cccc"?A:token==="Bearer dddd.eeee.ffff"?B:null;
  if(!id)return reply({},403);
  if(req.method()==="GET"){
   check(u.searchParams.get("user_id")==="eq."+id,"owner query");
   if(foreign)return reply([{id:ROW,user_id:id===A?B:A,slot:"primary",envelope:rows.get(A)?.envelope}]);
   return reply(rows.has(id)?[rows.get(id)]:[]);
  }
  if(req.method()==="POST"){
   const body=req.postDataJSON();
   check(body.user_id===id&&body.slot==="primary","owner insert");check(!req.postData().includes(pass)&&!req.postData().includes(key),"no secret or plaintext record");
   if(rows.has(id))return reply({},409);
   const row={id:ROW,user_id:id,slot:"primary",envelope:body.envelope};rows.set(id,row);return reply([row],201);
  }
  return reply({},403);
 });
 const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));page.on("dialog",d=>d.accept());
 await page.goto(new URL("/account",disabled).href,{waitUntil:"networkidle"});
 let panel=page.locator(".rc62-cloud-vault");await panel.locator("summary").click();check(await panel.getByText("Cloud backup disabled in this build.",{exact:true}).isVisible(),"default-off");check(requests.length===0,"offline network silence");
 await page.goto(new URL("/account",base).href,{waitUntil:"networkidle"});panel=page.locator(".rc62-cloud-vault");
 const login=async email=>{await page.getByLabel("Email",{exact:true}).fill(email);await page.getByLabel("Password",{exact:true}).fill("synthetic-password-123");await page.getByRole("button",{name:"Sign in to staging",exact:true}).click();await page.getByText("Session: signed in to staging",{exact:true}).waitFor()};
 await login("a@example.invalid");await panel.locator("summary").click();await page.evaluate(({key,fixture})=>localStorage.setItem(key,fixture),{key,fixture});
 await panel.getByRole("button",{name:"Check my encrypted backup"}).click();await panel.getByText("No cloud backup found for this account.",{exact:true}).waitFor();
 await panel.getByLabel("Cloud backup passphrase",{exact:true}).fill(pass);await panel.getByLabel("Repeat cloud backup passphrase",{exact:true}).fill(pass);await panel.getByRole("button",{name:"Create encrypted cloud backup"}).click();
 await panel.getByText("Encrypted backup created and read back. Keep your passphrase separately.",{exact:true}).waitFor();
 check(rows.size===1&&rows.has(A),"one encrypted owner row");check(await panel.getByRole("button",{name:"Create encrypted cloud backup"}).count()===0,"no overwrite");
 check(await page.evaluate(k=>localStorage.getItem(k),key)===fixture,"upload preserves local");
 await page.evaluate(k=>localStorage.removeItem(k),key);
 await panel.getByLabel("Cloud recovery passphrase").fill("incorrect-passphrase");await panel.getByRole("button",{name:"Decrypt cloud backup and preview"}).click();await panel.getByText("Wrong passphrase or modified backup; no records were changed.",{exact:true}).waitFor();check(await page.evaluate(k=>localStorage.getItem(k),key)===null,"wrong password no recovery");
 await panel.getByLabel("Cloud recovery passphrase").fill(pass);await panel.getByRole("button",{name:"Decrypt cloud backup and preview"}).click();await panel.getByText("Local recovery preview ready. Nothing restored.",{exact:true}).waitFor();check(await page.evaluate(k=>localStorage.getItem(k),key)===null,"preview no write");
 await panel.getByRole("button",{name:"Restore missing cloud records only"}).click();await panel.getByText("1 missing records restored; 0 skipped.",{exact:true}).waitFor();check(await page.evaluate(k=>localStorage.getItem(k),key)===fixture,"verified local recovery");
 await panel.getByLabel("Cloud recovery passphrase").fill(pass);await panel.getByRole("button",{name:"Decrypt cloud backup and preview"}).click();await panel.getByText("Local recovery preview ready. Nothing restored.",{exact:true}).waitFor();check(await panel.getByRole("button",{name:"Restore missing cloud records only"}).isDisabled(),"identical not overwritten");
 await page.getByRole("button",{name:"Sign out",exact:true}).click();await page.getByText("Signed out of this tab. Local study records were not deleted.",{exact:true}).waitFor();check(await panel.getByRole("button",{name:"Restore missing cloud records only"}).count()===0,"logout clears preview");
 await login("b@example.invalid");await panel.getByRole("button",{name:"Check my encrypted backup"}).click();await panel.getByText("No cloud backup found for this account.",{exact:true}).waitFor();check(rows.size===1&&!rows.has(B),"separate synthetic account");
 foreign=true;await panel.getByRole("button",{name:"Check my encrypted backup"}).click();await panel.getByText("Unexpected cloud backup ownership.",{exact:true}).waitFor();check(await panel.getByRole("button",{name:"Decrypt cloud backup and preview"}).count()===0,"foreign row rejected");
 check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"no overflow");check(external.length===0&&errors.length===0,"no external traffic or page errors");
 console.log("passed",width,mode);
 }finally{await context.close()}
}console.log(JSON.stringify({checks,failures:0,synthetic:true}))}finally{await browser.close()}
