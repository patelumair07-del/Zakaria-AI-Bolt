import {chromium} from "playwright";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const base=process.env.ZAKARIA_BROWSER_BASE||"http://127.0.0.1:4173";
const PASS="a-local-test-passphrase-with-30-chars";
const HIFZ="zakaria_revision_session_v1_hifz",DAWAH="zakaria_dawah_prep_v1",PRAYER="zakaria_portable_prayers_v1";
const initial={
 [HIFZ]:JSON.stringify({version:1,done:[false,false,false],mins:[15,15,15]}),
 [DAWAH]:JSON.stringify({version:1,areas:Object.fromEntries(["qualities","taleem","mashwarah","gasht","khurooj","sharing"].map(id=>[id,[false,false,false]]))})
};
let assertions=0;function check(value,reason){assert.ok(value,reason);assertions++;}
const browser=await chromium.launch({headless:true});
try{
 for(const size of [390,1280]){
  const context=await browser.newContext({viewport:{width:size,height:900},acceptDownloads:true,reducedMotion:"reduce"});
  const page=await context.newPage();
  const errors=[];page.on("pageerror",e=>errors.push(String(e)));
  await page.addInitScript(records=>{for(const [key,value] of Object.entries(records))if(localStorage.getItem(key)===null)localStorage.setItem(key,value);},initial);
  await page.goto(base+"/learning-goals",{waitUntil:"networkidle"});
  check((await page.locator("h1").first().innerText()).includes("Learning Goals"),"Learning UI not displayed");
  await page.getByLabel("Last ayah",{exact:true}).fill("8");
  await page.getByRole("button",{name:"Check portion boundaries"}).click();
  check(await page.getByRole("link",{name:"Open portion reference"}).count()===0,"Invalid Hifz range accepted");
  await page.getByLabel("Last ayah",{exact:true}).fill("7");
  await page.getByRole("button",{name:"Check portion boundaries"}).click();
  check(await page.getByRole("link",{name:"Open portion reference"}).getAttribute("href")==="https://quran.com/1/1-7","Hifz range link wrong");
  await page.getByRole("button",{name:"Start or resume practice"}).click();
  check(await page.getByRole("button",{name:"Pause practice"}).isEnabled(),"Practice timer failed to start");
  await page.getByRole("button",{name:"Pause practice"}).click();
  check(await page.getByRole("button",{name:"Start or resume practice"}).isEnabled(),"Practice timer failed to pause");
  check(await page.evaluate(key=>localStorage.getItem(key),HIFZ)===initial[HIFZ],"Practice mutated saved assignment");
  await page.getByRole("checkbox",{name:"Sabaq — new portion"}).check();
  check((await page.getByText("Review changes before saving",{exact:true}).count())===1,"Study change preview missing");
  await page.getByRole("button",{name:"Keep interrupted draft"}).click();
  check(await page.evaluate(key=>localStorage.getItem(key),HIFZ)===initial[HIFZ],"Checkpoint changed saved progress");
  await page.reload({waitUntil:"networkidle"});
  check(!(await page.getByRole("checkbox",{name:"Sabaq — new portion"}).isChecked()),"Checkpoint resumed without consent");
  page.once("dialog",dlg=>dlg.accept());
  await page.getByRole("button",{name:"Resume interrupted draft"}).click();
  check(await page.getByRole("checkbox",{name:"Sabaq — new portion"}).isChecked(),"Checkpoint did not resume");
  check(await page.evaluate(key=>localStorage.getItem(key),HIFZ)===initial[HIFZ],"Resuming checkpoint wrote saved progress");
  page.once("dialog",dlg=>dlg.accept());
  await page.getByRole("button",{name:"Discard checkpoint"}).click();
  await page.getByRole("button",{name:"Save session"}).click();
  let saved=await page.evaluate(key=>localStorage.getItem(key),HIFZ);
  check(JSON.parse(saved).done[0]===true,"Hifz checkbox did not save");
  check(JSON.parse(saved).mins.every(v=>v===15),"Study minutes unexpectedly changed");
  await page.goto(base+"/activities",{waitUntil:"networkidle"});
  check((await page.locator("h1").first().innerText()).includes("Dawah"),"Dawah screen missing");
  await page.getByRole("checkbox",{name:/Review the topic with a trusted teacher/}).check();
  await page.getByRole("button",{name:"Save preparation"}).click();
  const savedDawah=await page.evaluate(key=>localStorage.getItem(key),DAWAH);
  check(JSON.parse(savedDawah).areas.qualities[0]===true,"Dawah check not saved in existing schema");
  check(Object.keys(JSON.parse(savedDawah).areas).length===6,"Dawah record lost an area");
  await page.goto(base+"/salah",{waitUntil:"networkidle"});
  await page.getByLabel("Mosque name",{exact:true}).fill("Disposable test mosque");
  await page.getByLabel("UK service date",{exact:true}).fill("2026-11-27");
  await page.getByLabel("Fajr beginning",{exact:true}).fill("06:00");
  await page.getByLabel("Fajr congregation",{exact:true}).fill("06:30");
  await page.getByRole("button",{name:"Save personal timetable"}).click();
  const savedPrayer=await page.evaluate(key=>localStorage.getItem(key),PRAYER);
  check(JSON.parse(savedPrayer).rows[0].times[0].join(",")==="06:00,06:30","Personal timetable did not preserve beginning/congregation pair");
  await page.goto(base+"/backup",{waitUntil:"networkidle"});
  await page.getByLabel("Include saved personal prayer timetables (optional)").check();
  check((await page.locator("h1").first().innerText()).includes("Encrypted personal learning backup"),"Backup screen missing");
  await page.getByLabel("New passphrase (12–256 characters)").fill(PASS);
  await page.getByLabel("Repeat passphrase").fill(PASS);
  const downloadPromise=page.waitForEvent("download",{timeout:30000});
  await page.getByRole("button",{name:"Encrypt and download"}).click();
  const download=await downloadPromise;
  const path=await download.path(),file=readFileSync(path);
  check(file.length>200 && file.length<4200000,"Missing or malformed encrypted backup");
  const envelope=JSON.parse(file.toString());
  check(envelope.kind==="zakaria-ai-local-encrypted-vault"&&envelope.iterations===310000,"Backup is not RC9 format");
  // Simulate deletion of disposable record only; never any real student data.
  await page.evaluate(keys=>keys.forEach(key=>localStorage.removeItem(key)),[HIFZ,PRAYER]);
  check(await page.evaluate(key=>localStorage.getItem(key),HIFZ)===null,"Disposable Hifz deletion failed");
  await page.locator('input[type="file"]').setInputFiles({name:"test-vault.json",mimeType:"application/json",buffer:file});
  await page.getByLabel("Backup passphrase").fill(PASS);
  await page.getByRole("button",{name:"Decrypt and preview"}).click();
  await page.getByText("Restore preview — no records written yet").waitFor();
  check((await page.locator(".rc32-backup-preview").innerText()).includes("missing"),"Missing-only import preview not shown");
  page.once("dialog",async dlg=>{await dlg.accept()});
  await page.getByRole("button",{name:"Restore missing records only"}).click();
  const restored=await page.evaluate(key=>localStorage.getItem(key),HIFZ);
  check(await page.evaluate(key=>localStorage.getItem(key),PRAYER)===savedPrayer,"Encrypted recovery did not exactly restore prayer record");
  check(restored===saved,"Encrypted backup did not exactly restore the missing Hifz record");
  check((await page.evaluate(key=>localStorage.getItem(key),DAWAH))===savedDawah,"Encrypted restore overwrote the existing Dawah data");
  // A wrong passphrase must fail without modifying any record.
  await page.locator('input[type="file"]').setInputFiles({name:"test-vault.json",mimeType:"application/json",buffer:file});
  await page.getByLabel("Backup passphrase").fill("wrong-test-passphrase");
  await page.getByRole("button",{name:"Decrypt and preview"}).click();
  await page.getByText(/Wrong passphrase or modified backup/).waitFor();
  check(await page.evaluate(key=>localStorage.getItem(key),HIFZ)===saved,"Wrong passphrase modified saved data");
  check(errors.length===0,"JavaScript errors: "+errors.join("; "));
  await context.close();
 }
 console.log("PASS "+assertions+" native saved-data and encrypted-recovery browser assertions across mobile and desktop.");
}finally{await browser.close();}
