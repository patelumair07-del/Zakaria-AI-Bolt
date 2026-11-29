/** RC102 private revision practice browser acceptance. Synthetic notes only. */
import assert from "node:assert/strict";
import {chromium} from "playwright";

const base=new URL(process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173");
assert.equal(base.origin,"http://127.0.0.1:4173","Acceptance is restricted to the local built preview.");
const browser=await chromium.launch({headless:true,...(process.env.ZAKARIA_CHROMIUM_PATH?{executablePath:process.env.ZAKARIA_CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
let checks=0;
const check=(condition,message)=>{assert.ok(condition,message);checks++};
const firstNote="Synthetic note alpha: revise the first example carefully.";
const secondNote="Synthetic note beta: compare the second example clearly.";
try{
 for(const viewport of [{width:320,height:780},{width:390,height:844},{width:1280,height:900}]){
  for(const colorScheme of ["light","dark"]){
   const context=await browser.newContext({viewport,colorScheme,reducedMotion:"reduce"});
   try{
    const external=[],errors=[];
    await context.route("**/*",route=>{const url=new URL(route.request().url());if(url.origin===base.origin||["data:","blob:"].includes(url.protocol))return route.continue();external.push(url.origin);return route.abort()});
    const page=await context.newPage();
    page.on("pageerror",error=>errors.push(String(error)));
    await page.goto(new URL("/revision",base).href,{waitUntil:"networkidle"});
    const builder=page.locator(".rc101-recall-builder");
    await builder.getByLabel("Deck title").fill("RC103 synthetic practice");
    await builder.getByLabel("Study area").selectOption("hifz");
    await builder.getByLabel("Your notes").fill(firstNote+"\n"+secondNote);
    const before=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
    await builder.getByRole("button",{name:"Create recall deck"}).click();
    check(await builder.getByRole("heading",{name:"RC103 synthetic practice"}).count()===1,"Deck title missing");
    check((await builder.locator(".rc101-recall-session-heading").innerText()).includes("Hifz"),"Selected study area was not attached to the deck");
    await builder.getByLabel("Study area").selectOption("arabic");
    check((await builder.locator(".rc101-recall-stale").innerText()).includes("study area"),"Study-area edits did not trigger an accurate stale-deck warning");
    await builder.getByLabel("Study area").selectOption("hifz");
    check(await builder.locator(".rc101-recall-stale").count()===0,"Restoring the original study area did not clear the stale warning");
    check((await builder.locator(".rc101-recall-card h4").innerText())==="Recall the key idea from note 1.","Prompt reveals or mislabels source text");
    check(!(await builder.locator(".rc101-recall-card").innerText()).includes(firstNote),"Source note visible before reveal");
    await builder.getByRole("button",{name:"Reveal my note"}).click();
    check((await builder.locator(".rc101-recall-answer").innerText()).includes(firstNote),"Original note did not reveal");
    await builder.getByRole("button",{name:"Review again"}).click();
    check(await builder.getByRole("button",{name:"Review again"}).getAttribute("aria-pressed")==="true","Self-check selection not exposed accessibly");
    await builder.getByRole("button",{name:"Next",exact:true}).click();
    check((await builder.locator(".rc101-recall-card h4").innerText())==="Recall the key idea from note 2.","Next card navigation failed");
    check((await builder.locator(".rc101-recall-progress").innerText()).includes("2 of 2 cards viewed"),"Unique viewed-card progress did not advance");
    await builder.getByRole("button",{name:"Previous",exact:true}).click();
    check((await builder.locator(".rc101-recall-progress").innerText()).includes("2 of 2 cards viewed"),"Viewed progress decreased after moving backwards");
    await builder.getByRole("button",{name:"Next",exact:true}).click();
    await builder.getByRole("button",{name:"Nearly",exact:true}).click();
    await builder.getByRole("button",{name:"Finish",exact:true}).click();
    check(await builder.getByRole("heading",{name:"Session complete"}).count()===1,"Session did not complete");
    check((await builder.locator(".rc101-recall-summary").innerText()).includes("1\nReview again"),"Review self-check summary incorrect");
    check((await builder.locator(".rc101-recall-summary").innerText()).includes("1\nNearly"),"Nearly self-check summary incorrect");
    await builder.getByRole("button",{name:"Review this deck again"}).click();
    check(await builder.getByRole("button",{name:"Review again"}).getAttribute("aria-pressed")==="true","Restart unexpectedly erased the learner's self-check");
    check((await builder.locator(".rc101-recall-progress").innerText()).includes("1 of 2 cards viewed"),"Restart did not reset unique viewed-card progress");
    await builder.getByRole("button",{name:"Clear self-checks"}).click();
    check(await builder.getByRole("button",{name:"Review again"}).getAttribute("aria-pressed")==="false","Explicit clear did not erase self-checks");
    await builder.getByLabel("Your notes").fill(firstNote+"\n"+secondNote+"\nSynthetic note gamma.");
    check((await builder.locator(".rc101-recall-stale").innerText()).includes("previous version"),"Edited source did not warn about stale deck");
    await builder.getByRole("button",{name:"Create recall deck"}).click();
    check((await builder.locator(".rc101-recall-session-heading").innerText()).includes("3 prompts"),"Regenerated deck did not use edited notes");
    const ratedPrompt = await builder.locator(".rc101-recall-card h4").innerText();
    await builder.getByRole("button",{name:"Recalled",exact:true}).click();
    await builder.getByRole("button",{name:"Shuffle cards"}).click();
    check(await builder.locator(".rc101-recall-card").count()===1,"Shuffle removed active card");
    check((await builder.locator(".rc101-recall-progress").innerText()).includes("1 of 3 cards viewed"),"Shuffle did not begin a fresh viewed-card count");
    for(let index=0;index<3 && (await builder.locator(".rc101-recall-card h4").innerText())!==ratedPrompt;index++){
      await builder.getByRole("button",{name:"Next",exact:true}).click();
    }
    check((await builder.locator(".rc101-recall-card h4").innerText())===ratedPrompt,"Rated card could not be found after shuffle");
    check(await builder.getByRole("button",{name:"Recalled",exact:true}).getAttribute("aria-pressed")==="true","Shuffle detached the self-check from its stable card identity");
    const after=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
    check(JSON.stringify(after)===JSON.stringify(before),"Revision tool wrote to browser storage");
    check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Horizontal overflow at "+viewport.width);
    check(external.length===0,"Unexpected external request");
    check(errors.length===0,"Uncaught browser error: "+errors.join("; "));
   }finally{await context.close()}
  }
 }
 console.log(JSON.stringify({checks,failures:0,scope:"local built preview; synthetic notes; 3 viewports; light/dark"}));
}finally{await browser.close()}
