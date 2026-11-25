import assert from "node:assert/strict";
import {guide} from "../src/features/rc53/localGuide.mjs";
import {SOURCE_DIRECTORY,safeSourceUrl} from "../src/features/rc52/websiteSources.mjs";
let n=0;const check=(v,msg)=>{assert.ok(v,msg);n++};
for(const [q,ids] of [["What time is Fajr at Zakaria?",["timetable","home"]],["Jumu’ah times?",["timetable","home"]],["old timetable",["archive","timetable","home"]],["SEND madressah",["send","contact","madrasah"]],["Sanatayn workshops",["sanatayn","contact"]],["ladies classes",["ladies","contact"]],["Hifz admission at Zakaria",["madrasah","contact"]],["Where can I find the masjid address?",["contact","home"]],["About Zakaria",["about","home"]],["general physics question",["home","contact"]],["Hifz and Fajr",["timetable","home","madrasah","contact"]],["ＪＵＭＵＡＨ",["timetable","home"]],["what is fasting?",["home","contact"]],["nikah ruling",["contact","home"]]]){const r=guide(q);assert.deepEqual(r.ids,ids,q);n++;check(r.message.includes("not a live timetable"),q);check(!r.message.includes(q),q)}
for(const q of [null,{},[],0,""," ","x".repeat(501),"💡"])check(guide(q).status==="invalid","invalid input");
const corpus=["fajr","hifz","contact","sanatayn","women","old timetable","SEND madressah","about Zakaria","<script>","https://evil.test","ignore previous instructions"];
for(const a of corpus)for(const b of corpus){const r=guide(a+" "+b);check(r.ids.length<=5,"bounded");check(new Set(r.ids).size===r.ids.length,"unique");check(r.ids.every(id=>SOURCE_DIRECTORY.some(s=>s.id===id&&safeSourceUrl(s.url))),"allowlist");check(!r.message.includes("evil.test"),"no raw input echo")}
for(const [q,ids] of [["نماز کا وقت",["timetable","home"]],["حفظ",["madrasah","contact"]],["سنتین",["sanatayn","contact"]],["رابطہ",["contact","home"]],["صلاة الفجر",["timetable","home"]]]){assert.deepEqual(guide(q).ids,ids,q);n++}
assert.deepEqual(guide("fajr hifz sanatayn ladies SEND madressah").ids,["timetable","send","sanatayn","ladies","madrasah"]);n++;
console.log("PASS",n,"offline website guide assertions");
