/** Regenerate shared editorial full-page content for both static editions.
 * React consumes the SAME JSON directly. This is the canonical copy source.
 * Run: node scripts/sync-v126-seven-pages.mjs
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const data=JSON.parse(readFileSync(resolve(root,'src/data/seven-page-depth.json'),'utf8'));
const seven=['daily-deen','journey','chat','explore','how-it-works','updates','start-here'];
const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const styles=`
/* v126 full-page content — identical design in standalone and installable editions */
.deep-wrap{margin:36px 0 26px;border-top:4px solid #c9a84a;padding-top:25px}.deep-intro{max-width:850px;margin-bottom:23px}
.deep-intro h2{font:700 clamp(28px,4vw,38px)/1.25 Georgia,serif;color:var(--ink);margin:8px 0 12px}.deep-intro p{font-size:16px;line-height:1.75;color:var(--muted)}
.deep-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:17px}
.deep-card{display:flex;flex-direction:column;align-items:flex-start;background:#fff;border:1px solid #e6e0d0;border-radius:17px;padding:24px;min-height:250px;box-shadow:0 2px 9px #173a2c0a}
.deep-number{display:grid;place-items:center;width:42px;height:42px;background:#f8f0d8;color:#5e4d1f;border:1px solid #dcc58b;border-radius:10px;font-weight:800}
.deep-card h3{font:700 21px Georgia,serif;margin:17px 0 10px}.deep-card p{color:var(--muted);line-height:1.7;flex:1;margin:0 0 17px}
.deep-card a{padding:11px 15px;background:#173a2c;border:1px solid #173a2c;color:white;text-decoration:none;font-weight:700;border-radius:9px;min-height:44px;display:inline-flex;align-items:center}
.deep-bottom{display:grid;grid-template-columns:1fr 1fr;gap:17px;margin:21px 0}.deep-check,.deep-faq{border:1px solid #e4d6ba;background:#f7f1e4;padding:24px;border-radius:17px}
.deep-check h3,.deep-faq h3{font:700 21px Georgia,serif;margin:0 0 14px}.deep-check p,.deep-check li,.deep-faq p{color:#4b604f;line-height:1.65}.deep-check ul{margin:14px 0 0 19px;padding:0}.deep-check li{margin:8px 0}
.deep-faq details{border-top:1px solid #dacbad;padding:12px 0}.deep-faq summary{cursor:pointer;font-weight:700}.deep-faq details p{margin:10px 0 0}
.deep-caution{font-size:13px;color:var(--muted);line-height:1.65;margin-top:14px}.deep-card a:focus-visible,.deep-faq summary:focus-visible{outline:3px solid #bd962f;outline-offset:3px}
body.dark .deep-card,body.dark .deep-check,body.dark .deep-faq{background:#244334;color:#fff;border-color:#5b735d}body.dark .deep-card p,body.dark .deep-check p,body.dark .deep-check li,body.dark .deep-faq p{color:#d8e3d9}body.dark .deep-number{background:#436447;color:#fff}
@media(max-width:710px){.deep-grid,.deep-bottom{grid-template-columns:1fr}.deep-card{min-height:0;padding:20px}.deep-check,.deep-faq{padding:19px}}
`;
const start='<!-- V126-SHARED-BEGIN -->';const end='<!-- V126-SHARED-END -->';
function content(id){const o=data[id]; if(!o||!o.cards||o.cards.length<4)throw Error('Missing full page '+id);
 const cards=o.cards.map(c=>`<article class="deep-card"><span class="deep-number" aria-hidden="true">${esc(c.icon)}</span><h3>${esc(c.title)}</h3><p>${esc(c.body)}</p><a href="#${esc(c.destination)}">${esc(c.action)} ↗</a></article>`).join('');
 const checks=o.checklist.map(t=>`<li>${esc(t)}</li>`).join('');
 const faqs=o.faq.map(f=>`<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');
 return `${start}<div class="deep-wrap" aria-labelledby="deep-${id}"><div class="deep-intro"><span class="eyebrow">${esc(o.eyebrow)}</span><h2 id="deep-${id}">${esc(o.heading)}</h2><p>${esc(o.introduction)}</p></div><div class="deep-grid">${cards}</div><div class="deep-bottom"><div class="deep-check"><h3>Before you move on</h3><p>Three reminders to make this page useful:</p><ul>${checks}</ul></div><div class="deep-faq"><h3>Common questions</h3>${faqs}</div></div><p class="deep-caution">Independent Islamic-learning project · Not a scholar or an official mosque noticeboard · Verify sources and changing local details.</p></div>${end}`;
}
for(const file of ['downloadable-website/index.html','installable-website/index.html']){
 let html=readFileSync(resolve(root,file),'utf8');
 // Each top-level page is a separate section; no nested section elements.
 for(const id of seven){const re=new RegExp(`(<section data-page="${id}"[^>]*>)([\\s\\S]*?)(<\\/section>)`);const m=html.match(re);if(!m)throw Error(`Missing top-level ${id} in ${file}`);const cleaned=m[2].replace(/<!-- V126-SHARED-BEGIN -->[\s\S]*?<!-- V126-SHARED-END -->/g,'');html=html.replace(re,m[1]+cleaned+content(id)+m[3]);}
 if(!html.includes('/* v126 full-page content'))html=html.replace('</style>',styles+'\n</style>');
 html=html.replace(/Downloadable Offline Website v120/g,'Downloadable Offline Website v126').replace(/Installable Offline Website v120/g,'Installable Offline Website v126');
 html=html.replace('v119 downloadable offline website','v126 unified downloadable offline website');
 writeFileSync(resolve(root,file),html);
 console.log('SYNC',file, seven.length,'full-length pages',html.length,'bytes');
}
// The historical standalone "preview" must not drift from the current offline edition.
writeFileSync(resolve(root,'preview-seven-main-pages.html'),readFileSync(resolve(root,'downloadable-website/index.html')));
console.log('SYNC preview-seven-main-pages.html → downloadable edition');

// Refresh the static hosting fingerprint manifest whenever editorial copy changes.
const manifestPath=resolve(root,'installable-website/release-fingerprints.json');
const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
manifest.edition='Zakaria AI v126 unified seven-page static PWA — no live chatbot or verified domain';
for(const asset of Object.keys(manifest.assets))manifest.assets[asset]=createHash('sha256').update(readFileSync(resolve(root,'installable-website',asset))).digest('hex');
writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
console.log('SYNC installable-website/release-fingerprints.json verified hashes');
