/**
 * v163: Capture all seven primary pages in real compiled React at guest-only desktop/mobile sizes.
 * Never navigates signed-in pages or captures private data.
 * Screenshots are review evidence, not a substitute for interactive testing.
 */
import { createServer } from "node:http";
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { join, dirname, resolve, extname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const dist=join(root,"dist");
const output=join(root,"artifacts","v163-visual-qa");
const media={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".json":"application/json",".webmanifest":"application/manifest+json"};
const captures=[
 ["desktop-home","home",1365,900],
 ["mobile-home","home",390,844],
 ["desktop-start-here","start-here",1365,900],
 ["mobile-start-here","start-here",390,844],
 ["mobile-start-here-tall","start-here",390,2100],
 ["mobile-community","updates",390,844],
 ["mobile-community-tall","updates",390,2500],
 ["desktop-community","updates",1365,1500],
 ["desktop-daily-reflection","daily-deen",1365,1500],
 ["mobile-daily-reflection","daily-deen",390,1600],
 ["desktop-your-journey","journey",1365,1500],
 ["mobile-your-journey","journey",390,1600],
 ["desktop-ask-zakaria-ai","chat",1365,1400],
 ["mobile-ask-zakaria-ai","chat",390,1600],
 ["desktop-explore","explore",1365,1500],
 ["mobile-explore","explore",390,1600]
];
function browserExe() {
 for(const name of [process.env.ZAKARIA_TEST_BROWSER,"chromium","chromium-browser","google-chrome"]){
  if(!name)continue;
  const p=spawnSync(name,["--version"],{timeout:3000,encoding:"utf8"});
  if(p.status===0)return name;
 }
 throw new Error("Real Chrome/Chromium browser not installed; cannot claim visual inspection.");
}
function pngDimensions(buffer){
 if(buffer.length<24||buffer.subarray(0,8).toString("hex")!=="89504e470d0a1a0a")throw new Error("Screenshot is not PNG");
 return [buffer.readUInt32BE(16),buffer.readUInt32BE(20)];
}
async function capture(browser,url,name,width,height){
 const profile=await mkdtemp(join(tmpdir(),"zakaria-visual-guest-"));
 const destination=join(output,name+".png");
 const env={...process.env};
 delete env.DBUS_SESSION_BUS_ADDRESS;
 try{
  const result=await new Promise(resolveResult=>{
   const child=spawn(browser,[
    "--headless=new","--disable-gpu","--disable-dev-shm-usage","--no-sandbox",
    "--disable-extensions","--disable-background-networking","--no-first-run",
    "--no-default-browser-check","--hide-scrollbars","--force-device-scale-factor=1",
    "--window-size="+width+","+height,
    "--virtual-time-budget=5500","--user-data-dir="+profile,
    "--screenshot="+destination,url,
   ],{stdio:["ignore","ignore","pipe"],env,detached:process.platform!=="win32"});
   let timeout=false,stderr="";
   const timer=setTimeout(()=>{
     timeout=true;
     try{if(process.platform!=="win32"&&child.pid)process.kill(-child.pid,"SIGKILL");else child.kill("SIGKILL");}
     catch{try{child.kill("SIGKILL");}catch{}}
   },35000);
   child.stderr.on("data",chunk=>{if(stderr.length<10000)stderr+=chunk.toString()});
   child.on("error",error=>{stderr+=error.message;});
   child.on("close",code=>{clearTimeout(timer);resolveResult({code:timeout?124:code,stderr:stderr.slice(-1200)})});
  });
  if(result.code!==0||!existsSync(destination))throw new Error(name+" screenshot not created (browser exit="+result.code+"). "+result.stderr.replace(/https?:\/\/\S+/g,"[url]"));
  const bytes=readFileSync(destination);
  const [w,h]=pngDimensions(bytes);
  if(w<300||h<600||statSync(destination).size<6000)throw new Error("Invalid/empty rendered screenshot "+name+": "+w+"x"+h);
  console.log("PASS v163 visual capture: "+name+" "+w+"x"+h+" "+bytes.length+" PNG bytes");
 } finally {await rm(profile,{recursive:true,force:true});}
}
if(!existsSync(join(dist,"index.html"))||!existsSync(join(dist,"assets")))throw new Error("A real compiled React dist/ is required.");
mkdirSync(output,{recursive:true});
const server=createServer((request,response)=>{
 let reqPath="/";
 try{reqPath=decodeURIComponent(new URL(request.url||"/","http://localhost").pathname);}catch{response.writeHead(400).end();return;}
 const target=resolve(dist,"."+reqPath);
 if(target!==dist&&!target.startsWith(dist+"/")){response.writeHead(403).end();return;}
 const path=existsSync(target)&&!reqPath.endsWith("/")?target:join(dist,"index.html");
 try{
  const data=readFileSync(path);
  response.writeHead(200,{"Content-Type":media[extname(path)]||"application/octet-stream","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}).end(data);
 }catch{response.writeHead(404).end("Not found");}
});
await new Promise((resolveStart,reject)=>{
 server.once("error",reject);
 server.listen(0,"127.0.0.1",resolveStart);
});
try{
 const browser=browserExe();
 const base="http://127.0.0.1:"+server.address().port+"/";
 for(const [name,route,w,h] of captures){
  await capture(browser,base+"#/tab/"+route,name,w,h);
 }
 console.log("v163 real React visual evidence: "+captures.length+"/"+captures.length+" screens captured across all seven primary pages. Human review still required.");
}finally{server.close();}
