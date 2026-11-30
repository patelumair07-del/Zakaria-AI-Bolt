import {describe,it,expect} from "vitest";
import {SURAHS} from "../../zakaria-ai/quran/surahs";
import {canonicalReference,updateDossier,removeDossier,summarizeDossier,exportDossier,type ReviewEntry} from "./reviewDossier.mjs";
const entry:ReviewEntry={kind:"quran",claim:"Synthetic question",notes:"",source:"",question:"Ask a reviewer",reference:"1:1-7",checks:[true,false,true,false]};
describe("RC47 source workspace",()=>{
 it("validates all canonical metadata verse numbers",()=>{for(const s of SURAHS){for(let n=1;n<=s.numberOfAyahs;n++)expect(canonicalReference(s.number+":"+n)?.last).toBe(n);expect(()=>canonicalReference(s.number+":"+(s.numberOfAyahs+1))).toThrow()}});
 it("supports numeric scripts and rejects invalid ranges",()=>{expect(canonicalReference("٢:٢٥٥")?.label).toBe("2:255");expect(canonicalReference("۱:۱-۷")?.label).toBe("1:1-7");for(const x of ["1:8","0:1","1:7-1","1:1:1","https://quran.com/1","1 1:1","1:1 2"])expect(()=>canonicalReference(x)).toThrow()});
 it("bounds immutable add, edit and delete",()=>{let items:ReviewEntry[]=[];for(let i=0;i<12;i++)items=updateDossier(items,entry);expect(()=>updateDossier(items,entry)).toThrow();const edited=updateDossier(items,{...entry,claim:"Changed"},0);expect(items[0].claim).toBe(entry.claim);expect(edited[0].claim).toBe("Changed");expect(removeDossier(edited,0)).toHaveLength(11);expect(summarizeDossier(items).checks).toBe(24);expect(exportDossier(items)).toContain("UNVERIFIED")});
});
