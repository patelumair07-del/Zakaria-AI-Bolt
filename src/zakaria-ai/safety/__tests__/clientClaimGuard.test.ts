
import {describe,it,expect} from "vitest";
import {explicitClaimBlocks,normalizeReferenceDigits,claimBlockNotice} from "../clientClaimGuard";
describe("Local explicit claim defence",()=>{
 it.each(["Surah 1:8","Qur’an 999:1","Surah ٢:٢٥٥","Surah ۲:۲۵۵","Quran 2 verse 255","Surah 2:255-256","Qur'an 2:255–256"])("flags an unsupported explicit reference %s",s=>expect(explicitClaimBlocks(s,null)).toContain("unretrieved-reference"));
 it("allows one exact retrieved reference but rejects an expanded range",()=>{expect(explicitClaimBlocks("Surah ٢:٢٥٥","2:255")).toEqual([]);expect(explicitClaimBlocks("Surah 2:255-256","2:255")).toContain("unretrieved-reference")});
 it.each(['The Prophet said: "fabricated fixture"','A hadith states: “unverified fixture”','The Prophet Muhammad (peace be upon him) said: "fixture"'])("flags explicit attributed quotation %s",s=>expect(explicitClaimBlocks(s,null)).toContain("unverified-narration"));
 it("flags positive approval without treating a disclaimer as approval",()=>{expect(explicitClaimBlocks("Zakaria AI is officially endorsed by the Zakaria Masjid",null)).toContain("endorsement");expect(explicitClaimBlocks("Zakaria AI is not approved by the Zakaria Masjid",null)).toEqual([])});
 it.each(["The meeting starts at 12:30.","A 2:1 ratio.","Hadith retrieval is not implemented.","Ask a qualified scholar.","A general explanation of worship."])("keeps unrelated or disclaimer text %s",s=>expect(explicitClaimBlocks(s,null)).toEqual([]));
 it("normalizes both Arabic digit forms without altering other text",()=>expect(normalizeReferenceDigits("١٢٣۴۵۶")).toBe("123456"));
 it("does not repeat the unsupported content in the notice",()=>expect(claimBlockNotice()).not.toContain("fabricated fixture"));
});
