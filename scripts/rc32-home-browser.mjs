/**
 * Native Home browser acceptance against the built Bolt React preview.
 * No real accounts or production API credentials are used.
 * The test seeds disposable localStorage values on its own localhost origin.
 */
import { chromium } from "playwright";
import assert from "node:assert/strict";
const base=process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173";
const sample={
 "zakaria_revision_session_v1_hifz":JSON.stringify({version:1,done:[true,false,false],mins:[10,20,30]}),
 "zakaria_revision_session_v1_arabic":JSON.stringify({version:1,done:[false,true,false],mins:[5,10,15]}),
 "zakaria_revision_session_v1_alim":JSON.stringify({version:1,done:[true,true,false],mins:[15,30,45]}),
 "zakaria_dawah_prep_v1":JSON.stringify({version:1,areas:Object.fromEntries(["qualities","taleem","mashwarah","gasht","khurooj","sharing"].map(k=>[k,[true,false,false]]))})
};
let checks=0;
const check=(condition,message)=>{assert.ok(condition,message);checks++};
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:390,height:844},{width:768,height:1000},{width:1280,height:900}]){
  const context=await browser.newContext({viewport, reducedMotion:"reduce"});
  const page=await context.newPage();
  const pageErrors=[];page.on("pageerror",error=>pageErrors.push(String(error)));
  await page.addInitScript(values=>{
   for(const [key,value] of Object.entries(values)){
    if(localStorage.getItem(key)===null)localStorage.setItem(key,value);
   }
  },sample);
  await page.goto(base+"/", {waitUntil:"networkidle",timeout:40000});
  await page.locator(".rc32-native-home").waitFor();
  check((await page.locator(".hero h1").innerText()).includes("A place to begin"),"native Home hero missing");
  check(await page.locator(".rc32-today").count()===1,"native Today not embedded exactly once");
  check(await page.locator("iframe").count()===0,"native Home depends on iframe");
  check((await page.locator(".rc32-today").innerText()).includes("Sabqi"),"RC31 saved Hifz session missing");
  check((await page.locator(".rc32-today").innerText()).includes("6 / 18"),"Dawah checkmarks incorrect");
  check((await page.locator(".rc32-more").count())===1,"more-course expander missing");
  const controls=await page.locator(".rc32-home-action,.rc32-home-secondary summary,.rc32-today button").evaluateAll(nodes=>
   nodes.filter(node=>{const rect=node.getBoundingClientRect();return rect.width>0&&rect.height>0}).map(node=>{
    const rect=node.getBoundingClientRect();return {name:(node.textContent||"").trim().slice(0,60),height:rect.height,width:rect.width}
   })
  );
  check(controls.length>=5,"Home primary controls missing");
  for(const item of controls)check(item.height>=47.5 && item.width>=47.5,"Touch control smaller than 48 px: "+JSON.stringify(item));
  const screen=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:window.innerWidth}));
  check(screen.width<=screen.viewport+1,"Horizontal mobile/desktop page overflow: "+JSON.stringify(screen));
  const homeKeys=await page.evaluate(keys=>Object.fromEntries(keys.map(key=>[key,localStorage.getItem(key)])),Object.keys(sample));
  check(JSON.stringify(homeKeys)===JSON.stringify(sample),"Home changed saved study/Dawah records");
  const quick=page.getByRole("button",{name:/Quick Find · 24 routes/});
  await quick.click();
  const dialog=page.getByRole("dialog",{name:/Find your way around Zakaria AI/});
  await dialog.waitFor();
  await page.waitForFunction(()=>document.activeElement?.id==="rc32-quickfind-search",{},{timeout:3000});
  check(await page.evaluate(()=>document.activeElement?.id==="rc32-quickfind-search"),"Quick Find did not focus search");
  check((await dialog.locator("li").count())===6,"Default original featured route set is missing");
  await dialog.getByRole("button",{name:"Show all 24 routes"}).click();
  check((await dialog.locator("li").count())===24,"Quick Find lost canonical route identity");
  await page.getByRole("searchbox",{name:"Search original destinations"}).fill("notebook");
  check((await dialog.locator("li").count())===1,"Quick Find alias lookup not filtered");
  const native=dialog.getByRole("link",{name:/Notebook/});
  check(await native.getAttribute("href")==="/notebook","Native notebook destination missing");
  await dialog.getByRole("button",{name:"Pin Notebook"}).click();
  const savedPins=await page.evaluate(()=>localStorage.getItem("zakaria_quick_pins_v1"));
  check(JSON.parse(savedPins).includes("notebook"),"Pinned original route did not persist in RC31 preference format");
  await page.keyboard.press("Escape");
  check(await page.getByRole("dialog").count()===0,"Escape failed to close dialog");
  check(await quick.evaluate(node=>document.activeElement===node),"Quick Find focus was not restored");
  await page.reload({waitUntil:"networkidle"});
  check(await page.locator(".rc35-saved-navigation").getByText("Pinned pages (1)").count()===1,"Home pinned pages summary missing");
  await page.getByRole("button",{name:/Quick Find · 24 routes/}).click();
  check(await page.getByRole("button",{name:"Unpin Notebook"}).getAttribute("aria-pressed")==="true","Pinned route not restored after reload");
  await page.getByRole("searchbox",{name:"Search original destinations"}).fill("notebook");
  await page.getByRole("dialog").getByRole("link",{name:/Notebook/}).click();
  await page.waitForURL(/\/notebook$/);
  check(await page.getByRole("heading",{name:"Private study notebook"}).count()===1,"Notebook candidate not rendered");
  await page.getByRole("link",{name:"Original preserved route"}).click();
  await page.waitForURL(/legacy-fallback\?route=notebook$/);
  check((await page.locator("main").innerText()).includes("Requested original destination: notebook"),"Fallback route selection lost");
  check(await page.locator("iframe").count()===0,"Unverified legacy file executed");
  check(JSON.parse(await page.evaluate(()=>localStorage.getItem("zakaria_quick_recent_v1"))).includes("notebook"),"Fallback recent route not remembered");
  await page.getByRole("link",{name:"Back to native Home"}).click();
  await page.getByRole("link",{name:"Continue personal revision"}).first().click();
  await page.waitForURL(/\/learning-goals$/);
  check((await page.locator("h1").first().innerText()).includes("Learning Goals"),"Native study destination broken");
  const after=await page.evaluate(keys=>Object.fromEntries(keys.map(key=>[key,localStorage.getItem(key)])),Object.keys(sample));
  check(JSON.stringify(after)===JSON.stringify(sample),"Navigation modified a saved record");
  await page.goto(base+"/salah",{waitUntil:"networkidle"});
  check(await page.getByRole("heading",{name:"Personal dated prayer timetable"}).count()===1,"Personal prayer editor missing");
  await page.goto(base+"/account",{waitUntil:"networkidle"});
  check((await page.locator("main").innerText()).includes("Staging account access is disabled"),"Unconfigured account unexpectedly enabled");
  await page.goto(base+"/notebook",{waitUntil:"networkidle"});
  await page.getByLabel("Note title").fill("Disposable note");
  await page.getByLabel("Study note").fill("Test-only learning text");
  await page.getByRole("button",{name:"Save private note"}).click();
  check(JSON.parse(await page.evaluate(()=>localStorage.getItem("zakaria-ai.study-notebook.v1"))).items[0].title==="Disposable note","Notebook save failed");
  await page.reload({waitUntil:"networkidle"});
  check(await page.getByRole("heading",{name:"Disposable note"}).count()===1,"Notebook reload failed");
  await page.getByRole("button",{name:"Review export copy"}).click();
  await page.getByLabel("Exact text to remove").fill("Test-only");
  await page.getByRole("button",{name:"Remove exact text"}).click();
  check(!(await page.getByLabel("Redacted export preview").locator("pre").innerText()).includes("Test-only"),"Redaction preview leaked removed literal");
  check(await page.getByRole("button",{name:"Export reviewed copy"}).isDisabled(),"Export permitted without review consent");
  check(JSON.parse(await page.evaluate(()=>localStorage.getItem("zakaria-ai.study-notebook.v1"))).items[0].answer==="Test-only learning text","Redaction changed original notebook");
  await page.getByRole("button",{name:"Close export preview"}).click();
  await page.getByLabel("Personally reviewed — not authenticated").check();
  await page.getByLabel("Needs personal review only").check();
  check(await page.getByRole("heading",{name:"Disposable note"}).count()===0,"Notebook review filter failed");
  await page.getByLabel("Needs personal review only").uncheck();
  const original=JSON.parse(await page.evaluate(()=>localStorage.getItem("zakaria-ai.study-notebook.v1"))).items[0];
  const archive={format:"zakaria-ai.study-notebook.backup",version:1,exportedAt:Date.now(),items:[{...original,answer:"Do not overwrite"},{id:"disposable-import-id",title:"Imported test note",answer:"Disposable archive content",addedAt:Date.now(),checkedByUser:false}]};
  await page.getByLabel("Notebook JSON file").setInputFiles({name:"disposable-notebook.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(archive))});
  await page.getByRole("heading",{name:"Import preview — nothing written"}).waitFor();
  check(JSON.parse(await page.evaluate(()=>localStorage.getItem("zakaria-ai.study-notebook.v1"))).items.length===1,"Notebook import preview wrote records");
  page.once("dialog",dlg=>dlg.accept());
  await page.getByRole("button",{name:"Import missing notes only"}).click();
  const merged=JSON.parse(await page.evaluate(()=>localStorage.getItem("zakaria-ai.study-notebook.v1"))).items;
  check(merged.length===2&&merged[0].answer===original.answer,"Notebook import overwrote original or failed to add missing note");
  await page.goto(base+"/updates",{waitUntil:"networkidle"});
  await page.getByLabel("Search directory").fill("Rida");
  check(await page.getByRole("link",{name:/Open source: Rida/}).count()===3,"Directory search failed");
  await page.goto(base+"/visitor",{waitUntil:"networkidle"});
  await page.getByLabel("Confirm the opening and congregation times directly.").check();
  check((await page.locator("main").innerText()).includes("1 of 4 personal checks marked"),"Visit checklist failed");
  await page.goto(base+"/tools",{waitUntil:"networkidle"});
  check(await page.locator(".rc38-groups li").count()===24,"Full navigation directory missing routes");
  await page.goto(base+"/quran-references",{waitUntil:"networkidle"});
  await page.getByLabel("Search surahs by name or number").fill("2");
  await page.getByRole("button",{name:"Select Al-Baqara",exact:true}).click();
  await page.getByLabel("Verse number").fill("255");
  check(await page.getByRole("link",{name:"Open verse on Quran.com"}).getAttribute("href")==="https://quran.com/2:255","Verse URL invalid");
  await page.getByLabel("Verse number").fill("287");
  check(await page.getByRole("link",{name:"Open verse on Quran.com"}).count()===0,"Invalid verse link shown");
  await page.goto(base+"/scholar",{waitUntil:"networkidle"});
  await page.getByLabel("Your question").fill("Disposable question for a teacher");
  await page.getByRole("button",{name:"Review question draft"}).click();
  check((await page.locator(".rc36-draft").innerText()).includes("Disposable question for a teacher"),"Private scholar draft missing");
  await page.getByRole("button",{name:"Clear draft"}).click();
  check(await page.locator(".rc36-draft").count()===0,"Private draft not cleared");
  await page.goto(base+"/duas",{waitUntil:"networkidle"});
  await page.getByLabel("Search duas").fill("Increase me in knowledge");
  const arabicBefore=await page.locator(".rc37-arabic").first().innerText();
  await page.getByText("Reading display options",{exact:true}).click();
  await page.getByLabel("Reading density").selectOption("spacious");
  await page.getByLabel("High-contrast Arabic text").check();
  check(await page.locator(".rc42-reading-spacious.rc42-arabic-contrast").count()===1,"Reading appearance not applied");
  check(await page.locator(".rc37-arabic").first().innerText()===arabicBefore,"Reading preference changed Arabic text");
  await page.getByLabel("Reading density").selectOption("compact");
  check(await page.getByRole("button",{name:"Add to session favourites"}).evaluate(el=>el.getBoundingClientRect().height>=47.5),"Compact density shrank touch target");
  check(await page.getByRole("heading",{name:"Increase me in knowledge",exact:true}).count()===1,"Dua missing");
  await page.getByRole("button",{name:"Add to session favourites"}).click();
  await page.getByLabel("Session favourites only").check();
  check(await page.getByRole("button",{name:"Remove from session favourites"}).count()===1,"Favourite filter failed");
  await page.getByRole("button",{name:"Save dua preferences"}).click();
  check(JSON.parse(await page.evaluate(()=>localStorage.getItem("zakaria-ai.daily-dua.preferences.v1"))).favoriteIds.includes("increase-knowledge"),"Dua preference did not persist");
  await page.reload({waitUntil:"networkidle"});
  await page.getByLabel("Session favourites only").check();
  check(await page.getByRole("heading",{name:"Increase me in knowledge",exact:true}).count()===1,"Saved dua favourite lost after reload");
  await page.goto(base+"/deen-tools",{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"Count +1"}).click();
  check(await page.getByLabel("Session count").innerText()==="1","Counter increment failed");
  await page.getByRole("button",{name:"Undo count"}).click();
  check(await page.getByLabel("Session count").innerText()==="0","Counter undo failed");
  await page.goto(base+"/hadith-guide",{waitUntil:"networkidle"});
  await page.getByLabel("Record the exact wording and where you found it.").check();
  check((await page.locator("main").innerText()).includes("1 of 4 study steps checked"),"Hadith review count wrong");
  await page.goto(base+"/daily-deen",{waitUntil:"networkidle"});
  const prior=await page.getByRole("heading",{name:"Qur’an reflection"}).locator("..").innerText();
  await page.getByRole("button",{name:"Next reflection"}).click();
  check(await page.getByRole("heading",{name:"Qur’an reflection"}).locator("..").innerText()!==prior,"Daily reflection navigation failed");
  await page.goto(base+"/start-here",{waitUntil:"networkidle"});
  await page.getByLabel("What would you like to do?").selectOption("sources");
  check(await page.getByRole("link",{name:"Hadith guide",exact:true}).count()===1,"Onboarding source route missing");
  await page.goto(base+"/surah",{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"1",exact:true}).click();
  check((await page.locator("main").innerText()).includes("Correct reference."),"Surah practice feedback failed");
  await page.getByRole("button",{name:"Next surah question"}).click();
  check((await page.locator("main").innerText()).includes("Question 2 of 114"),"Surah practice navigation failed");
  await page.goto(base+"/revision",{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"Preview weekly handout"}).click();
  check((await page.locator(".rc38-handout").innerText()).includes("Total planned time: 90 minutes"),"Weekly handout plan failed");
  await page.emulateMedia({media:"print"});
  check(await page.locator(".rc38-handout").isVisible(),"Print handout hidden");
  check(!(await page.getByRole("button",{name:"Print weekly handout"}).isVisible()),"Print button visible on paper");
  await page.emulateMedia({media:"screen"});
  await page.goto(base+"/activities",{waitUntil:"networkidle"});
  check((await page.locator("main").innerText()).includes("No authorised local Tabligh schedule is configured"),"Unverified Tabligh schedule warning missing");
  await page.goto(base+"/ask/",{waitUntil:"networkidle"});
  await page.waitForURL(/\/ask$/);
  check(await page.getByRole("main").count()===1,"Trailing slash chat route failed");
  await page.goto(base+"/backup/",{waitUntil:"networkidle"});
  await page.waitForURL(/\/backup$/);
  check((await page.locator("h1").innerText()).includes("Encrypted personal learning backup"),"Trailing slash backup route failed");
  await page.getByRole("link",{name:"Skip to main content"}).focus();
  await page.keyboard.press("Enter");
  check(await page.evaluate(()=>document.activeElement?.id==="main-content"),"Skip to main focus failed");
  await page.goto(base+"/",{waitUntil:"networkidle"});
  await page.getByRole("button",{name:/Quick Find · 24 routes/}).click();
  await page.getByLabel("Also remember direct page visits (optional)").check();
  await page.keyboard.press("Escape");
  await page.goto(base+"/hadith-guide",{waitUntil:"networkidle"});
  check(JSON.parse(await page.evaluate(()=>localStorage.getItem("zakaria_quick_recent_v1")))[0]==="hadith-guide","Opt-in direct route history failed");
  await page.goto(base+"/",{waitUntil:"networkidle"});
  await page.getByRole("button",{name:/Quick Find · 24 routes/}).click();
  await page.getByLabel("Also remember direct page visits (optional)").uncheck();
  await page.keyboard.press("Escape");
  await page.goto(base+"/duas",{waitUntil:"networkidle"});
  check(JSON.parse(await page.evaluate(()=>localStorage.getItem("zakaria_quick_recent_v1")))[0]==="hadith-guide","Opt-out did not stop direct history");
  await page.goto(base+"/ask",{waitUntil:"networkidle"});
  await page.getByLabel("Type your question").fill("Disposable test question");
  await page.getByRole("button",{name:"Send message"}).click();
  await page.locator(".msg-user").waitFor();
  page.once("dialog",dlg=>dlg.accept());
  await page.getByRole("button",{name:"Clear private chat"}).click();
  check(await page.locator(".chat-messages").count()===0,"Private chat did not clear");
  check(await page.getByLabel("Type your question").inputValue()==="","Chat draft did not clear");
  check(pageErrors.length===0,"Browser page exceptions: "+pageErrors.join("; "));
  await context.close();
 }
 console.log("PASS "+checks+" native Home browser assertions across 390px, 768px and 1280px.");
}finally{await browser.close();}
