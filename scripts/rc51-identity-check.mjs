import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const css=read("src/styles/zakaria-identity.css"),html=read("index.html");
const palette={"light":{"canvas":"#f7f5f1","surface":"#ffffff","raised":"#f1ece2","ink":"#222222","muted":"#5f584e","primary":"#b89a5f","on":"#15110e","link":"#735a2b","line":"#aa9e88","focus":"#755923","warm":"#f3e6cc","warmInk":"#57411b"},"dark":{"canvas":"#15110e","surface":"#211c17","raised":"#30281f","ink":"#f6f1e8","muted":"#cdc2af","primary":"#b89a5f","on":"#15110e","link":"#e4c58a","line":"#91816a","focus":"#dfbc78","warm":"#40321f","warmInk":"#f5d89f"}};
const pairs=[["ink","canvas"],["ink","surface"],["ink","raised"],["muted","surface"],["muted","raised"],["link","surface"],["link","canvas"],["link","raised"],["on","primary"],["warmInk","warm"],["focus","canvas"],["focus","surface"]];
const lum=function lum(hex){const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]},ratio=function ratio(a,b){const v=[lum(a),lum(b)].sort((x,y)=>y-x);return (v[0]+.05)/(v[1]+.05)};
let n=0;
for(const [mode,p] of Object.entries(palette)){
 const block=mode==="light"?css.match(/:root\{([^}]+)\}/)?.[1]:css.match(/:root\[data-theme="dark"\]\{([^}]+)\}/)?.[1];
 assert.ok(block);n++;
 for(const [k,v] of Object.entries(p)){const aliases={on:"on-primary",warm:"warm-surface",warmInk:"warm-ink"};assert.ok(block.includes("--z-"+(aliases[k]||k)+":"+v+";"),mode+" token "+k);n++}
 for(const [a,b] of pairs){assert.ok(ratio(p[a],p[b])>=4.5,mode+" "+a+"/"+b);n++}
}
for(const p of ["public/zakaria-ai-mark.svg","public/zakaria-ai-pattern.svg"]){const svg=read(p);assert.ok(svg.startsWith("<svg"));assert.ok(!/<script|<image|href=|https?:\/\//i.test(svg.replace('http://www.w3.org/2000/svg','')));n+=2}
assert.ok(html.includes('/zakaria-ai-mark.svg'));assert.ok(!/fonts\.google|bolt\.new/.test(html));n+=2;
assert.ok(read("src/components/Hero.tsx").includes('lang="ar" dir="rtl"'));assert.ok(read("src/components/Hero.tsx").includes("An independent learning companion"));assert.ok(read("src/components/Footer.tsx").includes("Not officially endorsed"));n+=3;
assert.ok(read("src/components/ChatSection.tsx").includes("CONNECTION_LABELS[connectionStatus]"));assert.ok(read("src/components/ChatSection.tsx").includes("safeQuranCitationUrl"));n+=2;
assert.ok(read("src/features/theme/use-theme.ts").includes('zakaria.theme'));n++;
const native=read("src/styles/rc32-tools.css");
assert.ok(!/background:white(?=[;}])/.test(native));assert.ok(native.includes("background:white!important"));assert.ok(native.includes(".rc42-arabic-contrast"));n+=3;
assert.ok(css.includes("max-height:calc(100dvh - 90px)"));assert.ok(css.includes('.rc32-course-tabs button[aria-pressed="true"]'));n+=2;
assert.ok(css.includes('--font-body:"Plus Jakarta Sans"'));assert.ok(css.includes("#b89a5f"));assert.ok(css.includes("#15110e"));n+=3;
console.log("PASS",n,"identity source and contrast checks; not full rendered accessibility acceptance.");
