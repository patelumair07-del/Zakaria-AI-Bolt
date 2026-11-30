import {describe,it,expect} from "vitest";
import {encodePortfolio,decodePortfolio,validateEntries,type ReviewEntry} from "../rc55/portfolio.mjs";
import {resolveReviewRound} from "../rc55/resolveRound";
import {buildFollowUp,encryptPortfolio,decryptPortfolio,parseEnvelope} from "./portfolioTools.mjs";
const entries:ReviewEntry[]=[{target:{course:"hifz",surah:1,start:1,end:3,stage:"Sabaq"},marks:["teacher","independent","repeat"]},{target:{course:"hifz",surah:1,start:2,end:4,stage:"Manzil"},marks:["prompted","teacher","unreviewed"]}];
describe("RC58 portfolio integration",()=>{
 it("deduplicates overlap without losing cautious outcomes",()=>{const p=buildFollowUp(entries,resolveReviewRound,validateEntries,5);expect(p.unique).toBe(4);expect(p.observations).toBe(6);expect(p.teacher.map(x=>x.label)).toEqual(["1:1","1:3"]);expect(p.scheduled[0].label).toBe("1:2");expect(p.remaining[0].label).toBe("1:4")});
 it("authenticates encrypted transfer and rejects wrong passphrases",async()=>{const raw=encodePortfolio(entries,resolveReviewRound);const encrypted=await encryptPortfolio(raw,"test-passphrase-only");expect(parseEnvelope(encrypted).salt.length).toBe(16);expect(decodePortfolio(await decryptPortfolio(encrypted,"test-passphrase-only"),resolveReviewRound)).toEqual(entries);await expect(decryptPortfolio(encrypted,"incorrect-passphrase")).rejects.toThrow();const tampered=JSON.parse(encrypted);tampered.payload=(tampered.payload[0]==="A"?"B":"A")+tampered.payload.slice(1);await expect(decryptPortfolio(JSON.stringify(tampered),"test-passphrase-only")).rejects.toThrow()},20000);
});
