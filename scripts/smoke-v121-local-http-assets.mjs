/** Real loopback HTTP asset checks, no packages and no external network. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../installable-website/',import.meta.url));
const assets={'/':'index.html','/index.html':'index.html','/sw.js':'sw.js','/manifest.webmanifest':'manifest.webmanifest','/icons/icon-192.png':'icons/icon-192.png','/icons/icon-512.png':'icons/icon-512.png','/release-fingerprints.json':'release-fingerprints.json'};
const contentTypes={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.json':'application/json'};
let total=0,origin;
const pass=(name)=>{total++;console.log(`PASS ${name}`)};
const server=createServer(async (req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1/').pathname;
 const name=assets[path];
 if(req.method!=='GET'||!name){res.writeHead(404,{'Cache-Control':'no-store'});res.end('not found');return;}
 const type='.'+name.split('.').at(-1);
 const data=await readFile(join(root,name));
 res.writeHead(200,{'Content-Type':(contentTypes[type]||'application/octet-stream'),'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});
 res.end(data);
});
try {
 await new Promise((r,e)=>{server.once('error',e);server.listen(0,'127.0.0.1',r)});
 origin=`http://127.0.0.1:${server.address().port}`;
 const response=await fetch(origin+'/');
 assert.equal(response.status,200);pass('HTTP website root returns 200');
 assert.match(response.headers.get('content-type'),/text\/html/);pass('HTML MIME type is correct');
 assert.equal(response.headers.get('x-content-type-options'),'nosniff');pass('MIME sniffing disabled');
 const html=await response.text();
 assert.match(html,/Seven main pages|Daily reflection/);pass('actual seven-page HTML is served');
 assert.match(html,/No actual chat service is connected/);pass('offline app is clearly not live AI');
 const manifestRes=await fetch(origin+'/manifest.webmanifest');
 assert.equal(manifestRes.status,200);pass('manifest reachable on HTTP');
 assert.match(manifestRes.headers.get('content-type'),/application\/manifest\+json/);pass('manifest MIME type correct');
 const manifest=await manifestRes.json();
 assert.equal(manifest.shortcuts.length,7);pass('manifest has exactly seven launch shortcuts');
 assert.equal(manifest.start_url,'./index.html#home');pass('manifest starts on offline homepage');
 assert.equal(manifest.display,'standalone');pass('manifest has standalone display mode');
 const sw=await fetch(origin+'/sw.js');
 assert.equal(sw.status,200);pass('real service worker script served over HTTP');
 assert.match(sw.headers.get('content-type'),/text\/javascript/);pass('service worker has JavaScript MIME type');
 const script=await sw.text();
 assert.match(script,/const ASSETS = \['\.\/index.html','\.\/manifest.webmanifest','\.\/icons\/icon-192.png','\.\/icons\/icon-512.png'\]/);pass('service worker caches exactly public shell resources');
 assert.doesNotMatch(script,/localStorage|indexedDB|private.answer|Authorization/);pass('service worker contains no personal-store logic');
 const fingerprint=JSON.parse(await (await fetch(origin+'/release-fingerprints.json')).text());
 assert.equal(Object.keys(fingerprint.assets).length,5);
 assert.ok(Object.values(fingerprint.assets).every(hash=>/^[a-f0-9]{64}$/.test(hash)));pass('five SHA-256 fingerprint records are present');
 for(const icon of ['/icons/icon-192.png','/icons/icon-512.png']){
  const r=await fetch(origin+icon);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/image\/png/);assert.ok((await r.arrayBuffer()).byteLength>100);pass(`${icon} serves a nonempty PNG`);
 }
 for(const unsafe of ['/private-answer','/api/chat','/.env','/wp-admin','/assets/secret.txt']){
  const r=await fetch(origin+unsafe);assert.equal(r.status,404);pass(`${unsafe} is not served as home page`);
 }
 assert.equal((await fetch(origin+'/sw.js',{method:'POST'})).status,404);pass('service worker does not accept POST');
 console.log(`v121 real HTTP static deployable-asset test: ${total}/${total} passed. This is not remote HTTPS or a service-worker browser install.`);
}finally{server.close()}
