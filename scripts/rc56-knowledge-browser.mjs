import {chromium} from "playwright";
import assert from "node:assert/strict";
const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173");
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
try{for(const width of [320,390,1280])for(const mode of ["light","dark"]){
 const context=await browser.newContext({viewport:{width,height:900},colorScheme:mode,reducedMotion:"reduce"});
 try{
 const external=[],errors=[];await context.route("**/*",r=>{const u=new URL(r.request().url());if(u.origin===base.origin||["data:","blob:"].includes(u.protocol))return r.continue();external.push(u.origin);return r.abort()});
 const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));await page.goto(new URL("/source-review",base).href,{waitUntil:"networkidle"});
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 const library=page.locator(".rc56-library"),intake=page.locator(".rc56-intake");
 await library.locator("summary").click();
 check(await library.locator(".rc56-coverage").count()===1,"reviewed coverage panel");
 check((await library.locator(".rc56-coverage").innerText()).includes("0 approved records across 8 categories."),"empty approved corpus disclosed");
 await library.locator(".rc56-coverage details summary").click();check(await library.locator(".rc56-coverage li").count()===8,"all eight category counts shown");await library.getByLabel("Search reviewed knowledge").fill("prayer");await library.getByRole("button",{name:"Search approved records"}).click();check((await library.innerText()).includes("not currently available"),"empty corpus");
 await intake.locator("summary").click();await intake.getByLabel("Knowledge category").selectOption("zakaria");await intake.getByLabel("Optional listed Zakaria website source").selectOption("contact");
 await intake.getByLabel("Candidate title").fill("Synthetic private fixture");await intake.getByLabel("Candidate wording (unverified)").fill("Unreviewed wording");
 await intake.getByLabel("Source title and edition").fill("Fixture source");await intake.getByLabel("Exact reference, page or source location (plain text)").fill("Page 1");await intake.getByLabel("Question or issue for qualified reviewer").fill("Please check original.");
 await intake.getByRole("button",{name:"Add pending-review draft"}).click();check((await intake.innerText()).includes("1/20 drafts"),"draft captured");
 await intake.getByRole("button",{name:"Prepare review packet text"}).click();const raw=await intake.getByLabel("Pending-review packet (plaintext; copy manually)").inputValue();check(JSON.parse(raw).status==="pending-review","pending status");
 await library.getByLabel("Search reviewed knowledge").fill("Synthetic private fixture");await library.getByRole("button",{name:"Search approved records"}).click();check((await library.innerText()).includes("not currently available"),"draft never searched");
 const invalid=JSON.parse(raw);invalid.entries[0].approved=true;const paste=intake.getByLabel("Paste pending-review packet");await paste.fill(JSON.stringify(invalid));await intake.getByRole("button",{name:"Validate and import pending packet"}).click();check((await intake.innerText()).includes("Approval metadata is not accepted"),"approval smuggling blocked");check((await intake.innerText()).includes("1/20 drafts"),"invalid import atomic");
 await paste.fill(raw);page.once("dialog",d=>d.accept());await intake.getByRole("button",{name:"Validate and import pending packet"}).click();check(await paste.inputValue()==="","import completed");
 page.once("dialog",d=>d.accept());await intake.getByRole("button",{name:"Clear knowledge packet"}).click();check((await intake.innerText()).includes("0/20 drafts"),"clear");
 check(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))===before,"no persistence");check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"no horizontal overflow");check(external.length===0&&errors.length===0,"no external requests or page errors");
 }finally{await context.close()}
}console.log(JSON.stringify({checks,failures:0}))}finally{await browser.close()}
