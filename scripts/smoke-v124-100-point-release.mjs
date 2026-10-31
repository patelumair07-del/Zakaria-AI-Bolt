/**
 * v124: exactly 100 individually named, fail-closed static/code release contracts.
 * These are 100 audit gates, NOT 100 new user features, a live deployment,
 * an accessibility certification, an Islamic scholarly review, or a real AI test.
 * Everything reads the actual canonical source files and manifests.
 */
import assert from 'node:assert/strict';
import {readFileSync, statSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=(f)=>readFileSync(join(root,f),'utf8');
const bytes=(f)=>readFileSync(join(root,f));
const html=read('installable-website/index.html');
const sw=read('installable-website/sw.js');
const host=read('installable-website/_headers');
const manifest=JSON.parse(read('installable-website/manifest.webmanifest'));
const fingerprint=JSON.parse(read('installable-website/release-fingerprints.json'));
const workflow=read('.github/workflows/zakaria-ai-ci.yml');
const app=read('src/App.tsx');
const pkg=JSON.parse(read('package.json'));
const fullTabs=read('src/features/navigation/full-tabs.ts');
const share=html.match(/\/\* v120: share[\s\S]*?<\/script>/)?.[0]||'';
const sha=(f)=>createHash('sha256').update(bytes('installable-website/'+f)).digest('hex');
const publicAssets=['index.html','manifest.webmanifest','sw.js','icons/icon-192.png','icons/icon-512.png'];
const routes=['daily-deen','journey','chat','explore','how-it-works','updates','start-here'];
const labels=['Daily reflection','Your journey','Ask Zakaria AI','Explore','How it works','Community','Start here'];
let tested=0,group='';
const check=(label, fn)=>{try{fn();tested++;console.log(`PASS ${String(tested).padStart(3,'0')} [${group}] ${label}`);}catch(e){console.error(`FAIL [${group}] ${label}: ${e.message}`);throw e;}};
const includes=(content,needle)=>assert.ok(content.includes(needle),`Missing: ${needle}`);
const match=(content,regex)=>assert.match(content,regex);
const no=(content,regex)=>assert.doesNotMatch(content,regex);
const groupCount=()=>{if(tested%10!==0)throw Error(`${group} did not end on an exact ten-check boundary`);};

// 1. A truthful seven-tab independent project identity.
group='Identity and navigation';
check('HTML document declares English language',()=>match(html,/<html lang="en">/));
check('static title identifies offline independent preview',()=>includes(html,'Installable Offline Website v132') && includes(html,'Independent project; not an official mosque service'));
check('exactly seven primary navigation links',()=>assert.equal((html.match(/<a[^>]*data-go="/g)||[]).length,7));
check('exactly seven app home-screen shortcuts',()=>assert.equal(manifest.shortcuts.length,7));
check('all seven shortcut names agree with the user-visible navigation',()=>assert.deepEqual(manifest.shortcuts.map(s=>s.name),labels));
check('all seven shortcut URLs are only local fragment routes',()=>assert.deepEqual(manifest.shortcuts.map(s=>s.url),routes.map(r=>'./index.html#'+r)));
check('there are precisely seven non-home section destinations',()=>assert.equal((html.match(/<section data-page="/g)||[]).length,7));
check('a single home page is initially active',()=>assert.equal((html.match(/<section class="active" data-page="home"/g)||[]).length,1));
check('responsive menu reuses all canonical route keys',()=>includes(html,"const mobile=document.getElementById('mobile');mobile.innerHTML=keys.map"));
check('React full tabs are implemented separately from the static download',()=>{includes(app,'getTabFromHash');includes(fullTabs,'daily-deen');});groupCount();

// 2. Keyboard and assistive-technology affordances (source contracts, not certification).
group='Accessibility';
check('first keyboard tab can skip to main content',()=>match(html,/<a class="skip-to-content" href="#main-content">Skip to main content<\/a>/));
check('main landmark has its destination ID and programmatic focus',()=>match(html,/<main class="wrap" id="main-content" tabindex="-1">/));
check('seven navigable routes have H1 page headings',()=>assert.equal((html.match(/<h1 class="heading"[^>]*>/g)||[]).length,8));
check('mobile disclosure identifies its controlled menu',()=>match(html,/id="mobileToggle"[^>]*aria-controls="mobile"|aria-controls="mobile"[^>]*id="mobileToggle"/));
check('menu state is communicated through aria-expanded',()=>includes(html,"setAttribute('aria-expanded',String(opened))"));
check('active mobile link receives aria-current state',()=>includes(html,"a.dataset.mobilePage===key)a.setAttribute('aria-current','page')"));
check('mobile Escape closes and returns focus to its toggle',()=>{includes(html,"event.key==='Escape'");includes(html,"document.getElementById('mobileToggle').focus()");});
check('theme button exposes current pressed state',()=>{includes(html,'aria-pressed="false"');includes(html,"setAttribute('aria-pressed',String(active))");});
check('reduced-motion user preference is respected',()=>includes(html,'prefers-reduced-motion:reduce'));
check('route changes focus the destination heading',()=>includes(html,"title.focus({preventScroll:true})"));groupCount();

// 3. In-memory notes and consent boundaries.
group='Local privacy';
check('private reflection has a 4000-character input bound',()=>match(html,/id="reflection-entry"[^>]*maxlength="4000"/));
check('private learning question has a 1500-character input bound',()=>match(html,/id="question-input"[^>]*maxlength="1500"/));
check('reflection autocomplete is disabled',()=>match(html,/id="reflection-entry"[^>]*autocomplete="off"/));
check('question autocomplete is disabled',()=>match(html,/id="question-input"[^>]*autocomplete="off"/));
check('static preview never invokes browser persistent localStorage',()=>no(html,/\blocalStorage\b/));
check('static preview never invokes browser persistent indexedDB',()=>no(html,/\bindexedDB\b/));
check('static preview never invokes sessionStorage',()=>no(html,/\bsessionStorage\b/));
check('private note lifecycle resets on pagehide',()=>includes(html,"window.addEventListener('pagehide',clearPrivateMemory)"));
check('BFCache restore clears private memory',()=>includes(html,"if(e.persisted)clearPrivateMemory()"));
check('private reflection is not silently overwritten by templates',()=>includes(html,"!window.confirm('Replace your current private reflection?"));groupCount();

// 4. Offline question preparation must never pretend to be live AI.
group='Question preparation';
check('preview plainly states it has no connected chatbot',()=>includes(html,'No actual chat service is connected'));
check('preview labels simulated question output as non-AI',()=>includes(html,'Not a working AI chat'));
check('study question is never auto-sent by the static page',()=>no(html,/\bfetch\s*\(\s*['"`]https?:|\/functions\/v1\/zakaria-chat/));
check('question export uses text/plain rather than HTML',()=>includes(html,"type:'text/plain;charset=utf-8'"));
check('question input changes invalidate prior prepared text',()=>includes(html,"question.addEventListener('input',invalidatePrepared)"));
check('question category changes invalidate prior prepared text',()=>includes(html,"$('question-category').addEventListener('change',invalidatePrepared)"));
check('invalidated download is actually disabled',()=>match(html,/function invalidatePrepared\(\)[\s\S]*?\$\('download-question'\)\.disabled=true/));
check('download requires text to exactly match current preview',()=>includes(html,"prepared===$('question-result').textContent"));
check('clearing question also resets its category',()=>includes(html,"$('question-category').selectedIndex=0"));
check('personal question content is absent from share implementation',()=>{no(share,/question\.value|reflection\.value|prepared/);includes(share,'u.origin + u.pathname');});groupCount();

// 5. PWA offline shell - public-only origin-bound caching.
group='Offline behaviour';
check('HTML readiness and worker use identical versioned caches',()=>{includes(html,"const cacheName='zakaria-static-offline-v132'");includes(sw,"const CACHE = 'zakaria-static-offline-v132'");});
check('only four reviewed public shell assets can be cached',()=>match(sw,/const ASSETS = \['\.\/index\.html','\.\/manifest\.webmanifest','\.\/icons\/icon-192\.png','\.\/icons\/icon-512\.png'\]/));
check('service worker intercepts only GET requests',()=>includes(sw,"req.method !== 'GET'"));
check('service worker cannot intercept cross-origin responses',()=>includes(sw,"u.origin !== self.location.origin"));
check('service worker respects the registration scope',()=>includes(sw,'u.pathname.startsWith(scope.pathname)'));
check('only app homepage navigation has offline fallback',()=>includes(sw,'u.pathname !== home && u.pathname !== scope.pathname'));
check('offline fallback reads from versioned static cache',()=>includes(sw,'caches.open(CACHE).then(cache => cache.match'));
check('worker evicts previous-version static caches',()=>includes(sw,"k.startsWith('zakaria-static-offline-') && k !== CACHE"));
check('worker has no personal-data or authorization storage',()=>no(sw,/localStorage|indexedDB|Authorization|private.answer|setItem/));
check('offline-ready status needs cache AND active controller',()=>{includes(html,'navigator.serviceWorker.controller');includes(html,'await caches.keys()');});groupCount();

// 6. Cryptographic inventory and publishable file boundaries.
group='Package integrity';
check('fingerprints list exactly five permitted public payloads',()=>assert.deepEqual(Object.keys(fingerprint.assets).sort(),[...publicAssets].sort()));
check('index.html SHA-256 fingerprint matches current bytes',()=>assert.equal(sha('index.html'),fingerprint.assets['index.html']));
check('manifest SHA-256 fingerprint matches current bytes',()=>assert.equal(sha('manifest.webmanifest'),fingerprint.assets['manifest.webmanifest']));
check('service worker SHA-256 fingerprint matches current bytes',()=>assert.equal(sha('sw.js'),fingerprint.assets['sw.js']));
check('192px icon SHA-256 fingerprint matches current bytes',()=>assert.equal(sha('icons/icon-192.png'),fingerprint.assets['icons/icon-192.png']));
check('512px icon SHA-256 fingerprint matches current bytes',()=>assert.equal(sha('icons/icon-512.png'),fingerprint.assets['icons/icon-512.png']));
check('192px icon is nontrivial PNG file',()=>{assert.ok(statSync(join(root,'installable-website/icons/icon-192.png')).size>1000);assert.equal(bytes('installable-website/icons/icon-192.png').subarray(0,8).toString('hex'),'89504e470d0a1a0a');});
check('512px icon is nontrivial PNG file',()=>{assert.ok(statSync(join(root,'installable-website/icons/icon-512.png')).size>1000);assert.equal(bytes('installable-website/icons/icon-512.png').subarray(0,8).toString('hex'),'89504e470d0a1a0a');});
check('downloadable static root has only exact eight reviewed files',()=>{const listed=readdirSync(join(root,'installable-website')).sort();assert.deepEqual(listed,['README.md','_headers','icons','index.html','manifest.webmanifest','release-fingerprints.json','sw.js']);assert.deepEqual(readdirSync(join(root,'installable-website/icons')).sort(),['icon-192.png','icon-512.png']);});
check('manifest confines app identity and launch to relative site path',()=>{assert.equal(manifest.id,'./');assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./index.html#home');});groupCount();

// 7. Hosting headers that have to survive a real published attestation.
group='Public HTTP headers';
check('public preview robots header disables indexing',()=>includes(host,'X-Robots-Tag: noindex, nofollow'));
check('HTML robots meta also disables indexing',()=>includes(html,'name="robots" content="noindex,nofollow"'));
check('MIME type sniffing must be disabled',()=>includes(host,'X-Content-Type-Options: nosniff'));
check('referrer leakage is disabled',()=>includes(host,'Referrer-Policy: no-referrer'));
check('framing is denied',()=>includes(host,'X-Frame-Options: DENY'));
check('camera and microphone permissions disabled',()=>{includes(host,'camera=()');includes(host,'microphone=()');});
check('CSP blocks unexpected resource types by default',()=>includes(host,"default-src 'none'"));
check('CSP forbids third-party network calls',()=>{includes(host,"connect-src 'self'");no(host,/connect-src[^\n]*\*/);});
check('CSP denies frame ancestors',()=>includes(host,"frame-ancestors 'none'"));
check('critical HTML/SW/manifest each get no-cache revalidation',()=>{for(const f of ['/index.html','/sw.js','/manifest.webmanifest'])match(host,new RegExp(f.replace('.','\\.')+'\\s*\\n\\s*Cache-Control: no-cache, must-revalidate'));});groupCount();

// 8. The CI release chain cannot silently switch to production.
group='Manual review deployment';
check('static draft release is opt-in via manual dispatch',()=>{includes(workflow,'workflow_dispatch:');includes(workflow,'publish_static_preview:');});
check('static draft release depends on successful static browser job',()=>match(workflow,/static_draft_publish:[\s\S]*?needs: \[static_preview\]/));
check('draft job is explicitly gated on opt-in input',()=>includes(workflow,"inputs.publish_static_preview == true"));
check('deployment requires GitHub protected environment',()=>includes(workflow,'environment: static-preview'));
check('Netlify deploy skips root React build',()=>includes(workflow,'deploy --dir=installable-website --json --no-build'));
check('Netlify deployment does not carry --prod flag',()=>{const line=workflow.split('\n').find(x=>x.includes('netlify-cli@20 deploy'));assert.ok(line);no(line,/(^|\s)--prod(?:\s|$)/);});
check('draft receipt is verified before remote attestation',()=>{const job=workflow.split('  static_draft_publish:')[1].split('  migrations:')[0];assert.ok(job.indexOf('check-v122-draft-receipt')>=0);assert.ok(job.indexOf('check-v123-hosted-draft')>job.indexOf('check-v122-draft-receipt'));});
check('remote attestation must precede artifact upload',()=>{const job=workflow.split('  static_draft_publish:')[1].split('  migrations:')[0];assert.ok(job.indexOf('check-v123-hosted-draft')<job.indexOf('actions/upload-artifact@v4'));});
check('release artifacts never upload private unfiltered CLI receipt',()=>no(workflow,/path:.*\$RUNNER_TEMP\/zakaria-netlify-draft\.json/));
check('app and database jobs remain required for live staging',()=>includes(workflow,'needs: [app, migrations]'));groupCount();

// 9. Full React app's existing privacy boundaries remain intact.
group='Full-app safeguards';
check('saved chat history is opted OUT initially',()=>includes(app,'useState(false)'));
check('account switch actively clears chat',()=>match(app,/const handleAuthSessionChange[\s\S]*?clearChat\(\)/));
check('account switch disables history sharing',()=>match(app,/const handleAuthSessionChange[\s\S]*?setIncludeChatHistory\(false\)/));
check('account switch clears unsent input',()=>match(app,/const handleAuthSessionChange[\s\S]*?setInput\(""\)/));
check('account switch clears private reflection',()=>match(app,/const handleAuthSessionChange[\s\S]*?setReflectionDraft\(EMPTY_REFLECTION\)/));
check('private page lifecycle hook remains attached',()=>includes(app,'attachPrivatePageLifecycle(window'));
check('account-specific notebook storage keys remain separate',()=>includes(app,'studyNotebookKeyForAccount(nextId)'));
check('main React content provides keyboard skip navigation',()=>includes(app,'Skip to main content'));
check('React chat does not auto-enable history after loading saved chat',()=>match(app,/const handleLoadConversation[\s\S]*?setIncludeChatHistory\(false\)/));
check('React route focus respects back/forward navigation',()=>includes(app,'shouldFocusRouteRef.current = true'));groupCount();

// 10. Build and evidence gates remain explicit rather than fabricated.
group='Release evidence';
check('full React build uses TypeScript then Vite',()=>assert.equal(pkg.scripts.build,'tsc -b && vite build'));
check('real Vitest suite is defined separately',()=>assert.equal(pkg.scripts.test,'vitest run'));
check('dependency-free suite does not pretend to build React',()=>includes(read('scripts/verify-offline.mjs'),'do not replace Vitest'));
check('real static HTTP asset verifier is present',()=>includes(read('scripts/smoke-v121-local-http-assets.mjs'),'createServer'));
check('real PWA browser gate remains configured in CI',()=>{includes(workflow,'npm run verify:v130-real-pwa-browser');includes(read('scripts/run-v130-real-pwa-gate.mjs'),'smoke-v121-real-pwa-browser.mjs');});
check('PostgreSQL 16 is used for RLS migration integration',()=>includes(workflow,'image: postgres:16'));
check('staging chat provider canary remains separate',()=>includes(workflow,'check-live-staging-provider.mjs'));
check('security secrets scanner still runs before build',()=>includes(workflow,'npm run scan:secrets'));
check('production compiled assets must pass dist audit',()=>includes(workflow,'npm run verify:dist'));
check('this batch of 100 audit contracts is CI-enforced',()=>includes(workflow,'npm run smoke:v124-release-100'));groupCount();
assert.equal(tested,100);
console.log(`v124 100-point executable launch audit: ${tested}/100 passed. SOURCE/LOCAL checks only; not a live React build, remote deployment, Android install or theological review.`);
