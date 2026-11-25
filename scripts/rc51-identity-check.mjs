import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const css=read("src/styles/zakaria-identity.css"),html=read("index.html");
const palette={"light":{"canvas":"#f5f0e6","surface":"#fffdf7","raised":"#eaf3ef","ink":"#193c3a","muted":"#526662","primary":"#164c48","on":"#fffdf7","link":"#185e65","line":"#9aada5","focus":"#176675","warm":"#f5e8cb","warmInk":"#63451b"},"dark":{"canvas":"#101e20","surface":"#17292a","raised":"#203738","ink":"#eff2e8","muted":"#b9cbc5","primary":"#164c48","on":"#fffdf7","link":"#9bd5dc","line":"#78958e","focus":"#9bd5dc","warm":"#42351f","warmInk":"#f5d89f"}};
const pairs=[["ink","canvas"],["ink","surface"],["ink","raised"],["muted","surface"],["link","surface"],["link","canvas"],["on","primary"],["warmInk","warm"],["focus","canvas"],["focus","surface"]];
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
console.log("PASS",n,"identity source and contrast checks; not full rendered accessibility acceptance.");
