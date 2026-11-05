/**
 * Zakaria AI v160 internal progress and graph engine.
 * Offline only. Never imported into public src/. No student data, analytics
 * network calls, fake IP/LPR scores or assumption that linked-page = shipped.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const originalStatuses = ["linked-page", "official-source", "planned"];
const baselineSha = "b199098781c2b726f631296d636b52976959aa7e";
const releaseGates = [
  { name: "Locked dependencies, Vitest, TypeScript, Vite build", state: "baseline-verified" },
  { name: "Actual compiled React/Chromium browser checks", state: "baseline-verified" },
  { name: "Live disposable Supabase Auth and cross-account tests", state: "unverified" },
  { name: "Full private HTTPS staging, security and model scope", state: "unverified" },
  { name: "Qualified Islamic, safeguarding and mosque approval", state: "pending" },
  { name: "Explicit operator approval for production", state: "not-approved" },
];
const esc = value => String(value).replace(/[&<>"']/g, ch =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
const countFiles = (base, path, accept = () => true) => {
  const start = join(base,path);
  if (!existsSync(start)) return 0;
  const stack = [start];
  let count=0;
  while(stack.length){
    const current = stack.pop();
    for(const entry of readdirSync(current,{withFileTypes:true})){
      const full=join(current,entry.name);
      if(entry.isDirectory()) stack.push(full);
      else if(entry.isFile() && accept(relative(base,full))) count++;
    }
  }
  return count;
};
function groupStatuses(items) {
  const grouped = {};
  for(const item of items){
    assert.equal(typeof item.category,"string");
    assert.ok(originalStatuses.includes(item.status),"Unknown feature status: "+item.status);
    if(!grouped[item.category]) grouped[item.category]={"linked-page":0,"official-source":0,planned:0,total:0};
    grouped[item.category][item.status]++;
    grouped[item.category].total++;
  }
  return Object.entries(grouped).map(([name,counts])=>({name,...counts}));
}
export function collectAdvancedStats(base=projectRoot) {
  const read=path=>readFileSync(join(base,path),"utf8");
  const original=JSON.parse(read("PROJECT_VISION_100.json")).features;
  const extensions=JSON.parse(read("PROJECT_VISION_220.json")).items;
  assert.equal(original.length,100,"Reconcile new original requirement count");
  assert.equal(extensions.length,120,"Reconcile new extension count");
  assert.ok(extensions.every(x=>x.status==="proposed"),"Do not report proposed items as shipped");
  assert.equal(new Set([...original,...extensions].map(x=>x.id)).size,220,"Duplicate requirement ids");
  const categories=groupStatuses(original);
  const countStatus=s=>original.filter(item=>item.status===s).length;
  const primaryPages=[...read("src/features/navigation/main-pages.ts").matchAll(/\{ id: "([^"]+)", label: "([^"]+)"/g)]
    .map(m=>({id:m[1],label:m[2]}));
  assert.equal(primaryPages.length,7,"Exactly seven primary destinations expected");
  assert.equal(new Set(primaryPages.map(p=>p.id)).size,7);
  const progress=read("src/features/student/progress-storage.ts");
  const found=progress.match(/STUDY_PROGRESS_TRACKS:[^\n]*=\s*\[([^\]]+)\]/);
  assert.ok(found,"No independent course schema found");
  const studentCourses=[...found[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(studentCourses,["hifz","alim","sanatayn","foundations"]);
  const proposals=Object.entries(extensions.reduce((o,item)=>{
    o[item.category]=(o[item.category]||0)+1;return o;
  },{})).map(([name,total])=>({name,total}));
  const inventory={
    sourceFiles:countFiles(base,"src"),
    scriptFiles:countFiles(base,"scripts"),
    unitTestFiles:countFiles(base,"src",p=>/\.(test|spec)\.(ts|tsx|js|mjs)$/.test(p)),
    migrations:countFiles(base,"supabase/migrations",p=>p.endsWith(".sql")),
    workflows:countFiles(base,".github/workflows",p=>p.endsWith(".yml")||p.endsWith(".yaml")),
    docs:countFiles(base,"docs"),
  };
  const data = {
    version:160,
    generatedFrom:"canonical versioned requirement registers and source code (no live student data)",
    original:{total:original.length,linked:countStatus("linked-page"),official:countStatus("official-source"),planned:countStatus("planned"),categories},
    extensions:{total:extensions.length,proposed:extensions.filter(x=>x.status==="proposed").length,categories:proposals},
    navigation:{declared:primaryPages.length,expected:7,pages:primaryPages},
    studentCourses:{declared:studentCourses.length,expected:4,names:studentCourses,optionalSchemaSlots:studentCourses.length*3,expectedSlots:12},
    inventory, 
    release:{gates:releaseGates,documentedBaselineGates:2,totalGates:releaseGates.length,baselineSha,
      baselineEvidence:[
        "https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/42029141015",
        "https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/42029141025"
      ],
      warning:"Historical verified baseline only; do not treat as current branch CI or percentage launch safety."
    },
    ip:{measured:false,reason:"Per-requirement implementation acceptance checks are not complete"},
    lpr:{measured:false,reason:"Live auth, HTTPS staging, qualified source review and approval remain outstanding"},
  };
  assert.equal(data.original.linked+data.original.official+data.original.planned,100);
  assert.equal(data.extensions.total+data.original.total,220);
  return data;
}
export const progressString=(value,total,cells=20)=>{
  assert.ok(Number.isInteger(value)&&Number.isInteger(total)&&value>=0&&total>0&&value<=total);
  const filled=Math.round(value/total*cells);
  return "█".repeat(filled)+"░".repeat(cells-filled);
};
export function renderAdvancedMarkdown(data) {
  const o=data.original,s=data.studentCourses,n=data.navigation;
  const measurements=[
    ["Linked to page (not completed)",o.linked,o.total],
    ["Official source link (not integrated)",o.official,o.total],
    ["Still planned",o.planned,o.total],
    ["Primary page declarations",n.declared,n.expected],
    ["Independent student courses",s.declared,s.expected],
    ["Optional boolean checkmark slots",s.optionalSchemaSlots,s.expectedSlots],
    ["Catalogued extension ideas (not shipped)",data.extensions.proposed,data.extensions.total],
  ];
  return [
    "# Zakaria AI — advanced internal engineering stats (v160)",
    "",
    "Source-derived statistics, NOT account telemetry or a feature-completion certificate.",
    "",
    "| Measure | Progress | Count |",
    "| --- | --- | ---: |",
    ...measurements.map(([name,value,total])=>"| "+name+" | "+progressString(value,total)+" | "+value+"/"+total+" |"),
    "",
    "## Original scope by category (all values out of the category total)",
    "| Category | Linked page | Official link | Planned |",
    "| --- | ---: | ---: | ---: |",
    ...o.categories.map(c=>"| "+c.name+" | "+c["linked-page"]+" | "+c["official-source"]+" | "+c.planned+" |"),
    "",
    "## Proposed enhancements by category",
    ...data.extensions.categories.map(c=>"- "+c.name+": "+c.total+" proposed (0 verified shipped by this register)"),
    "",
    "## Repository inventory",
    ...Object.entries(data.inventory).map(([name,value])=>"- "+name+": "+value),
    "",
    "## Release gates",
    "Historical baseline: "+data.release.documentedBaselineGates+"/"+data.release.totalGates+
       " milestone gates evidenced at "+data.release.baselineSha.slice(0,8)+". This is NOT LPR.",
    ...data.release.gates.map((g,i)=>(i+1)+". ["+g.state+"] "+g.name),
    "",
    "IP: not measured. LPR: not measured. Neither may be shown as a fabricated percentage.",
    "Full production approval, live Supabase acceptance and qualified Islamic/masjid review remain outstanding.",
    "",
    "Charts: see the accompanying self-contained internal HTML file.",
    ""
  ].join("\n");
}
const pct=(n,d)=>Math.max(0,Math.min(100,100*n/d));
function bar(value,total,label){
  return '<div class="bar" role="img" aria-label="'+esc(label)+': '+value+' out of '+total+'">'
    +'<span style="width:'+pct(value,total).toFixed(2)+'%"></span></div>';
}
export function renderAdvancedHtml(data) {
  const o=data.original,ex=data.extensions;
  const categories=o.categories.map(c=>{
    const a=pct(c["linked-page"],c.total),b=pct(c["official-source"],c.total),d=pct(c.planned,c.total);
    return '<div class="category"><div class="category-label"><strong>'+esc(c.name)+'</strong>'
      +'<small>'+c["linked-page"]+' linked · '+c["official-source"]+' sources · '+c.planned+' planned</small></div>'
      +'<div class="stacked" role="img" aria-label="'+esc(c.name)+': '+c["linked-page"]+' linked, '
      +c["official-source"]+' official links, '+c.planned+' planned">'
      +'<span class="mapped" style="width:'+a+'%"></span>'
      +'<span class="official" style="width:'+b+'%"></span>'
      +'<span class="planned" style="width:'+d+'%"></span></div></div>';
  }).join("\n");
  const proposalRows=ex.categories.map(c=>'<div class="proposal"><span>'+esc(c.name)+'</span>'
    +bar(c.total,ex.total,c.name+' proposals')+'<b>'+c.total+' / '+ex.total+'</b></div>').join("");
  const gates=data.release.gates.map((g,i)=>'<li class="'+esc(g.state)+'"><span>'+(i+1)+'. '+esc(g.name)
    +'</span><b>'+esc(g.state.replaceAll("-"," "))+'</b></li>').join("");
  const inventory=Object.entries(data.inventory).map(([name,value])=>'<div class="metric mini"><small>'
    +esc(name.replace(/([A-Z])/g," $1"))+'</small><strong>'+value+'</strong></div>').join("");
  const cards=[
    ["220","Tracked scope items","100 original + 120 new proposals"],
    ["7 / 7","Primary destinations","Route declarations, not deployed proof"],
    ["4 / 4","Independent courses","12 optional checkmark slots"],
    [String(o.linked),"Original items linked to a page","NOT a count of completed features"],
  ].map(([value,label,sub])=>'<div class="metric"><strong>'+esc(value)+'</strong><span>'+esc(label)
    +'</span><small>'+esc(sub)+'</small></div>').join("");
  const donut='conic-gradient(var(--linked) 0 '+o.linked+'%, var(--official) '+o.linked+'% '
    +(o.linked+o.official)+'%, var(--planned) '+(o.linked+o.official)+'% 100%)';
  const nav=data.navigation.pages.map(p=>'<span class="pill">'+esc(p.label)+'</span>').join("");
  const courses=data.studentCourses.names.map(t=>'<span class="pill">'+esc(t)+'</span>').join("");
  const html=[
'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
'<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:;">',
'<title>Zakaria AI | Private Engineering Dashboard v160</title>',
'<style>',
':root{color-scheme:light;--ink:#153b32;--sub:#5a746d;--paper:#f4f8f4;--card:#fff;--linked:#2b8a69;--official:#d0a44f;--planned:#aabbb2;--stroke:#dbe7df}',
'*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.5 system-ui,Arial,sans-serif}',
'.wrap{max-width:1150px;margin:auto;padding:26px 22px 60px}header{border-radius:24px;padding:32px;background:#113b30;color:#fff;margin-bottom:22px}',
'header p{max-width:770px;color:#cce3d9;margin:6px 0 0}h1{font-size:clamp(28px,3.5vw,42px);letter-spacing:-1px;margin:0}h2{margin:0 0 16px;font-size:20px}',
'.eyebrow{color:#88d5b8;font-size:11px;text-transform:uppercase;font-weight:800;letter-spacing:2px;margin-bottom:12px}',
'.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:18px 0}',
'.metric,.panel{background:var(--card);border:1px solid var(--stroke);border-radius:18px;box-shadow:0 5px 20px #174c2610}',
'.metric{padding:20px;display:flex;flex-direction:column;gap:5px}.metric strong{font-size:30px;letter-spacing:-1px}.metric span{font-weight:750}.metric small{color:var(--sub)}',
'.sections{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px}.panel{padding:25px}.panel.full{margin-bottom:16px}',
'.donut-row{display:flex;align-items:center;gap:28px}.donut{width:174px;height:174px;flex:0 0 174px;border-radius:50%;display:grid;place-items:center}',
'.donut-inner{border-radius:50%;background:white;width:112px;height:112px;display:flex;flex-direction:column;justify-content:center;align-items:center}',
'.donut-inner strong{font-size:36px}.donut-inner small{font-size:11px;color:var(--sub)}.legend{display:grid;gap:11px}.legend span{display:flex;align-items:center;gap:10px}',
'.dot{display:inline-block;width:12px;height:12px;border-radius:50%}.mapped{background:var(--linked)}.official{background:var(--official)}.planned{background:var(--planned)}',
'.category{margin:16px 0}.category-label{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px}.category-label small{color:var(--sub)}',
'.stacked,.bar{display:flex;height:14px;overflow:hidden;background:#e5eee8;border-radius:99px;margin-top:8px}.stacked span,.bar span{display:block;height:100%}.bar span{background:var(--linked)}',
'.proposal{display:grid;grid-template-columns:1.1fr 1.7fr 70px;align-items:center;gap:14px;font-size:13px;margin:13px 0}.proposal .bar{margin:0}.proposal b{text-align:right;font-variant-numeric:tabular-nums}',
'.pills{display:flex;flex-wrap:wrap;gap:8px}.pill{background:#e7f2ed;border:1px solid #cee2d6;padding:5px 10px;border-radius:999px;font-size:12px}',
'.compact{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.mini{padding:14px}.mini small{text-transform:capitalize}.mini strong{font-size:22px}',
'.gates{padding:0;list-style:none;display:grid;gap:10px}.gates li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border:1px solid var(--stroke);border-radius:10px;font-size:13px}',
'.gates b{font-size:11px;text-transform:uppercase;white-space:nowrap}.baseline-verified b{color:#247955}.unverified b,.pending b{color:#89672d}.not-approved b{color:#99554e}',
'.notice{padding:14px 17px;border-left:4px solid var(--official);background:#fdf9ee;border-radius:9px;color:#5a4934;font-size:13px}',
'footer{color:var(--sub);font-size:12px;margin-top:22px}.split{display:grid;grid-template-columns:1fr 1fr;gap:16px}',
'@media(max-width:860px){.kpis{grid-template-columns:repeat(2,1fr)}.sections,.split{grid-template-columns:1fr}}',
'@media(max-width:580px){.wrap{padding:12px}.panel{padding:17px}.kpis{gap:8px}.metric{padding:14px}.metric strong{font-size:24px}.donut-row{flex-wrap:wrap}.proposal{grid-template-columns:1fr 60px}.proposal .bar{grid-column:1/3;grid-row:2}.proposal b{grid-column:2;grid-row:1}.compact{grid-template-columns:repeat(2,1fr)}}',
'</style></head><body><div class="wrap"><header><div class="eyebrow">PRIVATE ENGINEERING · SOURCE-BASED EVIDENCE</div>',
'<h1>Zakaria AI — Development Command Centre</h1><p>Internal charts and progress bars for source coverage, proposed scope, study features, CI inventories and release gates. No student information, live telemetry, or invented completion percentages.</p></header>',
'<div class="kpis">'+cards+'</div><div class="sections"><section class="panel"><h2>Original requirement mapping</h2>',
'<div class="donut-row"><div class="donut" style="background:'+donut+'" role="img" aria-label="100 original requirements: '+o.linked+' linked to pages, '+o.official+' official links, '+o.planned+' planned">',
'<div class="donut-inner"><strong>100</strong><small>original items</small></div></div>',
'<div class="legend"><span><i class="dot mapped"></i>'+o.linked+' linked to pages</span><span><i class="dot official"></i>'+o.official+' external sources</span><span><i class="dot planned"></i>'+o.planned+' planned</span></div></div>',
'<p class="notice">A link to a page is not evidence that a feature is finished.</p></section>',
'<section class="panel"><h2>Release milestone evidence</h2><div class="metric mini"><strong>2 / 6</strong><span>Historically evidenced gates</span>',
bar(2,6,"Release milestones evidenced at baseline"),
'<small>At verified baseline '+esc(data.release.baselineSha.slice(0,8))+' only. NOT IP, LPR, production approval or a live CI status.</small></div>',
'<p class="notice">IP and LPR remain unmeasured until feature acceptance, real staging and official approval are documented.</p></section></div>',
'<section class="panel full"><h2>Original requirements — category composition</h2><p>Each stacked bar represents 10 tracked items; green = linked page, gold = official link, grey = planned.</p>',
categories+'</section>',
'<div class="sections"><section class="panel"><h2>Additional enhancement backlog</h2><p>All 120 items below are <b>proposals</b>, not delivered features.</p>',
proposalRows+'</section><section class="panel"><h2>Release gate checklist</h2><ul class="gates">'+gates+'</ul>',
'<p class="notice">Two baseline gates are evidenced; live auth, HTTPS staging, human reviews and operator approval remain outstanding.</p></section></div>',
'<div class="sections"><section class="panel"><h2>Seven primary page declarations</h2><div class="pills">'+nav+'</div><p>7/7 route identifiers configured. Functional acceptance still requires browser and editorial checks.</p></section>',
'<section class="panel"><h2>Study course schema</h2><div class="pills">'+courses+'</div><p>Four tracks; three optional boolean checkmarks each = 12/12 slots. NOT student grades, achievements or encrypted account data.</p></section></div>',
'<section class="panel full"><h2>Repository engineering inventory</h2><div class="compact">'+inventory+'</div>',
'<p>Counts are calculated from local source directories when this report is generated; they are inventory counts, not quality scores.</p></section>',
'<footer>v160 · Offline/self-contained · Never publish this internal status report as part of the public mosque website. No network, scripts or cookies in this HTML. Source files: PROJECT_VISION_100.json, PROJECT_VISION_220.json, navigation and student-progress code.</footer>',
'</div></body></html>'
  ];
  return html.join("\n");
}
if(process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
  const stats=collectAdvancedStats();
  console.log(renderAdvancedMarkdown(stats));
  if(process.argv.includes("--write")){
    const outDir=join(projectRoot,"artifacts");
    mkdirSync(outDir,{recursive:true});
    writeFileSync(join(outDir,"zakaria-advanced-stats-v160.json"),JSON.stringify(stats,null,2)+"\n");
    writeFileSync(join(outDir,"zakaria-advanced-dashboard-v160.html"),renderAdvancedHtml(stats));
    writeFileSync(join(outDir,"zakaria-advanced-stats-v160.md"),renderAdvancedMarkdown(stats));
    console.log("Wrote developer-only JSON, HTML dashboard, Markdown stats to artifacts/ (NOT public/ or dist/).");
  }
}
