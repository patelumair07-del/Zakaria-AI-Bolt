/**
 * Evidence-only bundle size comparison. Run after npm run build.
 * Reports initial entry JS size versus the measured v161 baseline and all
 * lazy chunks. This is NOT a network performance, Lighthouse, or user audit.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const dist=join(root,"dist"), assetDir=join(dist,"assets");
const html=readFileSync(join(dist,"index.html"),"utf8");
const match=html.match(/<script\b[^>]*\bsrc="(\/assets\/[^"]+\.js)"/);
assert.ok(match,"Production HTML must have a Vite JS entry");
const name=match[1].slice("/assets/".length);
assert.ok(/^index-[A-Za-z0-9_-]{8,}\.js$/.test(name),"Expected content-addressed Vite entry");
const assets=readdirSync(assetDir).filter(x=>/\.(js|css)$/.test(x)).map(name=>{
 const size=statSync(join(assetDir,name)).size;
 return {name,bytes:size,kind:name.endsWith(".js")?"js":"css"};
});
const entry=assets.find(x=>x.name===name);
assert.ok(entry,"Entry missing from asset graph");
const chunks=assets.filter(x=>x.kind==="js"&&x.name!==name);
assert.ok(chunks.length>=3,"Expected multiple real dynamically loaded page chunks");
const baseline={name:"v161 one-file JS",entryBytes:641160,gzippedBytes:182290};
const reduction=baseline.entryBytes-entry.bytes;
const percent=Number((100*reduction/baseline.entryBytes).toFixed(1));
const totalJS=assets.filter(x=>x.kind==="js").reduce((sum,x)=>sum+x.bytes,0);
const report={
  version:162,measuredAt:"local compiled Vite dist on current commit; NO network timing",
  baseline,entryBytes:entry.bytes,totalJSBytes:totalJS,secondaryChunkCount:chunks.length,
  initialUncompressedReductionBytes:reduction,initialUncompressedReductionPercent:percent,
  secondaryChunks:chunks.sort((a,b)=>b.bytes-a.bytes),
  warning:"Entry size alone is not site speed; compression, cache, critical CSS, browser performance and real devices still require testing."
};
const bar=filled=>"█".repeat(Math.max(0,Math.min(20,Math.round(filled*20/100))))+"░".repeat(Math.max(0,20-Math.min(20,Math.round(filled*20/100))));
const markdown=[
 "# Zakaria AI v162 — verified compiled bundle audit","",
 "Compared against the measured v161 single-file JS asset, not an invented performance score.","",
 "| Bundle measurement | Bytes / count |",
 "| --- | ---: |",
 "| v161 JS entry (uncompressed) | "+baseline.entryBytes+" |",
 "| v162 initial JS entry (uncompressed) | "+entry.bytes+" |",
 "| Initial-entry saving (uncompressed) | "+reduction+" bytes ("+percent+"%) |",
 "| Secondary JS chunks | "+chunks.length+" |",
 "| Total JS shipped across all chunks | "+totalJS+" |",
 "",
 "On-demand split is for bandwidth on initial render; other pages still download their JS when opened.",
 "Initial-entry reduction: "+bar(Math.max(0,percent))+" (relative to v161 baseline, not a completion rate).",
 "",
 "## Secondary JavaScript chunks",
 ...report.secondaryChunks.map(x=>"- "+x.name+": "+x.bytes+" bytes"),
 "",
 "**Limitations:** "+report.warning,
 "",
 "**Offline note:** existing service worker precaches the entry app shell only. Secondary route chunks must be loaded online at least once before an offline visit can reuse their cache; test all routes in browsers before promising full offline mode.",
];
console.log(markdown.join("\n"));
if(process.argv.includes("--write")){
 const out=join(root,"artifacts");mkdirSync(out,{recursive:true});
 writeFileSync(join(out,"zakaria-bundle-v162.json"),JSON.stringify(report,null,2)+"\n");
 writeFileSync(join(out,"zakaria-bundle-v162.md"),markdown.join("\n")+"\n");
 console.log("Saved developer-only bundle audit to artifacts/.");
}
