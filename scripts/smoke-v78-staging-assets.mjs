import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {gzipSync} from 'node:zlib';
import {extractCompiledAssets, validateCompiledAssets} from './check-staging-release.mjs';
let n=0;
async function check(name, run) {await run();n++;console.log('PASS',name);}
const js='/assets/index-aB12_cd34.js';
const css='/assets/index-Cdef5678.css';
const html=`<!doctype html><html><head><link rel="stylesheet" href="${css}"></head><body><div id="root"></div><script type="module" src="${js}"></script></body></html>`;
const goodHeaders = {'cache-control':'public, max-age=31536000, immutable','x-content-type-options':'nosniff'};
const jsResponse = () => new Response('(()=>{const a=1;window.__ZAKARIA_TEST=a})();',{headers:{...goodHeaders,'content-type':'text/javascript'}});
const cssResponse = () => new Response('body { margin: 0; }',{headers:{...goodHeaders,'content-type':'text/css'}});
const mock = (jsReply = jsResponse(), cssReply = cssResponse()) => async url => url.endsWith('.js') ? jsReply : cssReply;
await check('extracts one hashed JS and CSS entrypoint',()=>assert.deepEqual(extractCompiledAssets(html),[{path:js,kind:'js'},{path:css,kind:'css'}]));
await check('rejects empty shell',()=>assert.equal(extractCompiledAssets(''),null));
await check('rejects uncompiled entrypoint',()=>assert.equal(extractCompiledAssets(html.replace(js,'/src/main.tsx')),null));
await check('rejects external asset URL',()=>assert.equal(extractCompiledAssets(html.replace(js,'https://evil.example/app.js')),null));
await check('rejects protocol-relative asset URL',()=>assert.equal(extractCompiledAssets(html.replace(js,'//evil.example/app.js')),null));
await check('rejects traversal',()=>assert.equal(extractCompiledAssets(html.replace(js,'/assets/../secrets-aabbccdd.js')),null));
await check('rejects query strings',()=>assert.equal(extractCompiledAssets(html.replace(js,js+'?token=secret')),null));
await check('requires one module script',()=>assert.equal(extractCompiledAssets(html.replace('type="module"','type="text/javascript"')),null));
await check('rejects multiple entrypoint scripts',()=>assert.equal(extractCompiledAssets(html.replace('</body>',`<script type="module" src="/assets/other-abcdef98.js"></script></body>`)),null));
await check('known Google Fonts stylesheet is permitted without a third-party fetch',()=>assert.deepEqual(extractCompiledAssets(html.replace('</head>','<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700" rel="stylesheet"></head>')),[{path:js,kind:'js'},{path:css,kind:'css'}]));
await check('rejects non-hashed CSS',()=>assert.equal(extractCompiledAssets(html.replace(css,'/style.css')),null));
await check('valid cached JS and CSS both pass',async()=>assert.deepEqual(await validateCompiledAssets('https://stage.example',html,mock()),[]));
await check('missing script is rejected',async()=>assert.match((await validateCompiledAssets('https://stage.example',html,mock(new Response('',{status:404}),cssResponse()))).join(),/status invalid|empty/));
await check('HTML rewrite instead of JS is rejected',async()=>assert.match((await validateCompiledAssets('https://stage.example',html,mock(new Response(html,{headers:{...goodHeaders,'content-type':'text/html'}}),cssResponse()))).join(),/MIME type invalid|HTML fallback/));
await check('JavaScript with misleading HTML body is rejected',async()=>assert.match((await validateCompiledAssets('https://stage.example',html,mock(new Response('<!doctype html><div id="root"></div>',{headers:{...goodHeaders,'content-type':'text/javascript'}}),cssResponse()))).join(),/HTML fallback/));
await check('missing immutable caching is rejected',async()=>assert.match((await validateCompiledAssets('https://stage.example',html,mock(new Response('x',{headers:{'content-type':'text/javascript','x-content-type-options':'nosniff'}}),cssResponse()))).join(),/cache policy/));
await check('missing nosniff is rejected',async()=>assert.match((await validateCompiledAssets('https://stage.example',html,mock(new Response('x',{headers:{'content-type':'text/javascript',...{'cache-control':goodHeaders['cache-control']}}}),cssResponse()))).join(),/nosniff/));
await check('wrong CSS MIME is rejected',async()=>assert.match((await validateCompiledAssets('https://stage.example',html,mock(jsResponse(),new Response('body{}',{headers:{...goodHeaders,'content-type':'text/plain'}})))).join(),/MIME type invalid/));
await check('JS request failure is rejected',async()=>assert.match((await validateCompiledAssets('https://stage.example',html,async url=>{if(url.endsWith('.js'))throw new Error('network');return cssResponse()})).join(),/unavailable/));
await check('truncated JavaScript download is rejected',async()=>assert.match((await validateCompiledAssets('https://stage.example',html,mock(new Response('partial',{headers:{...goodHeaders,'content-type':'text/javascript','content-length':'120'}}),cssResponse()))).join(),/truncated or length mismatch/));
await check('oversized streamed asset is rejected even without Content-Length',async()=>assert.match((await validateCompiledAssets('https://stage.example',html,mock(new Response('x'.repeat(5_000_001),{headers:{...goodHeaders,'content-type':'text/javascript'}}),cssResponse()))).join(),/streamed too large/));
await check('compressed asset Content-Length is not compared to decoded bytes',async()=>assert.deepEqual(await validateCompiledAssets('https://stage.example',html,mock(new Response('compressed content decoded by fetch',{headers:{...goodHeaders,'content-type':'text/javascript','content-length':'7','content-encoding':'br'}}),cssResponse())),[]));
await check('empty JavaScript response is rejected',async()=>assert.match((await validateCompiledAssets('https://stage.example',html,mock(new Response('',{headers:{...goodHeaders,'content-type':'text/javascript'}}),cssResponse()))).join(),/empty or HTML fallback/));
await check('no asset request sends credentials, or permits redirects',async()=>{
 const calls=[];
 await validateCompiledAssets('https://stage.example',html,async(url,options)=>{calls.push([url,options]);return url.endsWith('.js')?jsResponse():cssResponse()});
 assert.equal(calls.length,2);
 for(const [url,opt] of calls){assert.ok(url.startsWith('https://stage.example/assets/'));assert.equal(opt.credentials,'omit');assert.equal(opt.redirect,'error');assert.equal(opt.cache,'no-store');}
});
await check('real local HTTP transport retrieves JS + CSS and validates their response headers',async()=>{
 const requests=[];
 const server=createServer((req,res)=>{
  requests.push(req.url);
  if(req.url===js)res.writeHead(200,{...goodHeaders,'content-type':'text/javascript'}).end('window.__zakariaTest=1;');
  else if(req.url===css)res.writeHead(200,{...goodHeaders,'content-type':'text/css'}).end('body {color: black}');
  else res.writeHead(404).end();
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try {const origin=`http://127.0.0.1:${server.address().port}`;assert.deepEqual(await validateCompiledAssets(origin,html),[]);assert.deepEqual(requests,[js,css]);}
 finally {await new Promise(resolve=>server.close(resolve));}
});
await check('real HTTP gzip-compressed assets pass decoded stream checks',async()=>{
 const server=createServer((req,res)=>{
   const jsAsset=req.url===js;
   const body=gzipSync(jsAsset?'window.__zakariaBuilt=1;':'body{margin:0;}');
   res.writeHead(200,{...goodHeaders,'content-type':jsAsset?'text/javascript':'text/css','content-encoding':'gzip','content-length':String(body.byteLength)}).end(body);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try {assert.deepEqual(await validateCompiledAssets(`http://127.0.0.1:${server.address().port}`,html),[]);}
 finally {await new Promise(resolve=>server.close(resolve));}
});
await check('real HTTP SPA rewrite to HTML is not mistaken for a compiled bundle',async()=>{
 const server=createServer((_req,res)=>res.writeHead(200,{...goodHeaders,'content-type':'text/html'}).end(html));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try {const issues=await validateCompiledAssets(`http://127.0.0.1:${server.address().port}`,html);assert.ok(issues.some(item=>item.includes('MIME type invalid')));}
 finally {await new Promise(resolve=>server.close(resolve));}
});
console.log(`\n${n}/${n} staging-asset integrity assertions passed. The HTTP case is local, not a real deployed staging server.`);
