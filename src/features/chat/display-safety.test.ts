import {describe,expect,it} from "vitest";
import {CONNECTION_LABELS,safeQuranCitationUrl} from "./display-safety";
describe("Islamic citation link safety and honest connection status",()=>{
  const source={reference:"Surah Al-Baqarah (2:255)",translation:"Saheeh International",sourceUrl:"https://quran.com/2:255"};
  it("does not imply live AI before a response",()=>{
    expect(CONNECTION_LABELS.unverified).toMatch(/unverified/i);
    expect(CONNECTION_LABELS.demo).toMatch(/prototype/i);
    expect(CONNECTION_LABELS.unavailable).toMatch(/unavailable/i);
    expect(CONNECTION_LABELS.live).toMatch(/response was received/i);
  });
  it("accepts valid canonical verse links",()=>expect(safeQuranCitationUrl(source)).toBe("https://quran.com/2:255"));
  it.each([
    "javascript:alert(1)",
    "https://quran.com.evil.test/2:255",
    "http://quran.com/2:255",
    "https://quran.com@evil.test/2:255",
    "https://evil.test@quran.com/2:255",
    "https://quran.com:8443/2:255",
    "https://quran.com/2:254",
    "https://quran.com/2:255?redirect=https://evil.test",
    "https://quran.com/2:255#redirect",
    "https://quran.com/%32:255",
  ])("blocks unsafe or mismatched link %s",(url)=>expect(safeQuranCitationUrl({...source,sourceUrl:url})).toBe(null));
  it("rejects invalid verse numbers",()=>expect(safeQuranCitationUrl({...source,reference:"2:999",sourceUrl:"https://quran.com/2:999"})).toBe(null));
  it("rejects missing or malformed metadata",()=>{
    expect(safeQuranCitationUrl(null)).toBe(null);
    expect(safeQuranCitationUrl({...source,translation:"a".repeat(120)})).toBe(null);
  });
});
