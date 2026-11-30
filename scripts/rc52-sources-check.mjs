import assert from "node:assert/strict";
import {SOURCE_DIRECTORY,safeSourceUrl,searchSources} from "../src/features/rc52/websiteSources.mjs";
let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
check(new Set(SOURCE_DIRECTORY.map(s=>s.id)).size===SOURCE_DIRECTORY.length,"ids");check(new Set(SOURCE_DIRECTORY.map(s=>s.url)).size===SOURCE_DIRECTORY.length,"urls");
for(const s of SOURCE_DIRECTORY){check(safeSourceUrl(s.url),"source");check(searchSources(s.title,s.group).some(x=>x.id===s.id),"title");for(const group of ["all","Salah","Education","Community"])check(searchSources(s.title,group).some(x=>x.id===s.id)===(group==="all"||group===s.group),"group")}
for(const bad of ["http://zakariamasjid.org.uk/","https://zakariamasjid.org.uk.evil.test/","https://zakariamasjid.org.uk@evil.test/","https://evil.test@zakariamasjid.org.uk/","https://zakariamasjid.org.uk:443/","https://zakariamasjid.org.uk/?x=1","https://zakariamasjid.org.uk/#x","javascript:alert(1)","https://zakariamasjid.org.uk/unknown",null,{},[]])check(!safeSourceUrl(bad),"rejected source");
check(searchSources("SANATAYN","Education")[0]?.id==="sanatayn","alias");check(searchSources("","bad").length===0,"bad group");console.log("PASS",n,"website source directory checks");
