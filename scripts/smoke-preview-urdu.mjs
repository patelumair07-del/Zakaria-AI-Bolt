import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../Zakaria-AI-Website-Preview.html',import.meta.url),'utf8');
const selectors=['.navlinks a[href="#daily"]','.navlinks a[href="#journey"]','.navlinks a[href="#chat"]','.navlinks a[href="#explore"]','.navlinks a[href="#how-it-works"]','.navlinks a[href="#community"]','.nav-cta','.hero .eyebrow','.hero .btn-gold','.hero .btn-outline[href="#explore"]','.hero .btn-outline[href="#how-it-works"]','.hero-note','.hero-panel h2','#daily .section-head h2','#journey .section-head h2','#explore .section-head h2','#how-it-works .section-head h2','#pathSearch','.brand-sub','#reportTitle','#closeReport'];
let checks=0;
for(const selector of selectors){assert.ok(html.includes(`'${selector}'`),`missing Urdu translation: ${selector}`);checks++;}
for(const condition of ['translatePreview();document.documentElement.lang=','urduMode?item.ur:item.en','urduMode?item.ur:item.en ||','localStorage.setItem(\'zakaria-preview-language\'','partialBanner.textContent=urduMode']){assert.ok(html.includes(condition),condition);checks++;}
console.log(`${checks}/${checks} preview Urdu translation checks passed.`);
