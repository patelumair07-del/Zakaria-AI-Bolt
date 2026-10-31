import { describe, it, expect } from "vitest";
import {
  scanCitations,
  findQuranReferences,
  findHadithCollectionMentions,
  findHadithGradeClaims,
  findHadithReferenceMentions,
  findHadithAttributionClaims,
  buildSafetyNotice,
} from "../scan-citations";

describe("findQuranReferences", () => {
  it("detects standard surah:ayah format with religious context", () => {
    const refs = findQuranReferences("As stated in the Qur'an at 2:255, Allah is the Ever-Living.");
    expect(refs).toEqual([{ surah: 2, ayah: 255 }]);
  });

  it("detects 'Surah X verse Y' format", () => {
    const refs = findQuranReferences("Surah 3 verse 200 speaks about patience.");
    expect(refs).toEqual([{ surah: 3, ayah: 200 }]);
  });

  it("detects 'Quran X:Y' format", () => {
    const refs = findQuranReferences("Quran 36:82 is about Allah's power.");
    expect(refs).toEqual([{ surah: 36, ayah: 82 }]);
  });

  it("detects multiple references with religious context", () => {
    const refs = findQuranReferences("The Qur'an mentions patience at 2:153 and also 29:69.");
    expect(refs).toEqual([{ surah: 2, ayah: 153 }, { surah: 29, ayah: 69 }]);
  });

  it("deduplicates identical references with religious context", () => {
    const refs = findQuranReferences("The verse 2:255 is great. Refer to 2:255 again in the Qur'an.");
    expect(refs).toEqual([{ surah: 2, ayah: 255 }]);
  });

  it("rejects invalid surah numbers", () => {
    const refs = findQuranReferences("Surah 999:1 is not real.");
    expect(refs).toEqual([]);
  });

  it("rejects ayah numbers exceeding surah length", () => {
    const refs = findQuranReferences("Surah 1:999 exceeds Al-Fatiha's 7 verses.");
    expect(refs).toEqual([]);
  });

  it("detects references with surah context", () => {
    const refs = findQuranReferences("There are 114 surahs and surah 6:1 is valid.");
    expect(refs).toEqual([{ surah: 6, ayah: 1 }]);
  });

  it("does not detect random time-like patterns without religious context", () => {
    const refs = findQuranReferences("The meeting is at 3:15 today.");
    expect(refs).toEqual([]);
  });

  it("does not mistake a clock time for a verse reference in religious context", () => {
    const refs = findQuranReferences("The class is at 3:15 PM after the Qur'an lesson.");
    expect(refs).toEqual([]);
  });
});

describe("findHadithCollectionMentions", () => {
  it("detects Bukhari", () => {
    const found = findHadithCollectionMentions("As recorded in Sahih Bukhari...");
    expect(found.length).toBeGreaterThanOrEqual(1);
    expect(found.some((f) => /bukhari/i.test(f))).toBe(true);
  });

  it("detects Muslim", () => {
    const found = findHadithCollectionMentions("Sahih Muslim reports this.");
    expect(found.some((f) => /muslim/i.test(f))).toBe(true);
  });

  it("detects Abu Dawud", () => {
    const found = findHadithCollectionMentions("Sunan Abu Dawud has this report.");
    expect(found.some((f) => /abu\s+dawud/i.test(f))).toBe(true);
  });

  it("detects Tirmidhi", () => {
    const found = findHadithCollectionMentions("Jami at-Tirmidhi grades it hasan.");
    expect(found.some((f) => /tirmidhi/i.test(f))).toBe(true);
  });

  it("detects Ibn Majah", () => {
    const found = findHadithCollectionMentions("Sunan Ibn Majah records this.");
    expect(found.some((f) => /ibn\s+majah/i.test(f))).toBe(true);
  });

  it("deduplicates mentions", () => {
    const found = findHadithCollectionMentions("Bukhari says this. Bukhari also says that.");
    const bukhariCount = found.filter((f) => /bukhari/i.test(f)).length;
    expect(bukhariCount).toBe(1);
  });
});


describe("findHadithReferenceMentions", () => {
  it("detects explicit hadith number claims", () => {
    expect(findHadithReferenceMentions("See hadith no. 1234 for details.")).toEqual(["hadith no. 1234"]);
  });

  it("detects book and hadith number claims", () => {
    expect(findHadithReferenceMentions("Book 2, hadith 45 explains this.")).toEqual(["Book 2, hadith 45"]);
  });
});

describe("findHadithAttributionClaims", () => {
  it("detects a specific statement attributed to the Prophet", () => {
    expect(findHadithAttributionClaims("The Prophet said that kindness matters.")).toEqual(["The Prophet said"]);
  });

  it("does not flag a general description of prophetic teaching", () => {
    expect(findHadithAttributionClaims("The Prophet taught patience and kindness.")).toEqual([]);
  });

  it("detects claims phrased as what a hadith says", () => {
    expect(findHadithAttributionClaims("The hadith says we should do this.")).toEqual(["The hadith says"]);
  });

  it("detects prophetic attribution with a common honorific", () => {
    expect(findHadithAttributionClaims("The Prophet ﷺ said this.")).toEqual(["The Prophet ﷺ said"]);
  });
});

describe("findHadithGradeClaims", () => {
  it("detects 'sahih hadith' pattern", () => {
    const found = findHadithGradeClaims("This is a sahih hadith.");
    expect(found.length).toBeGreaterThanOrEqual(1);
  });

  it("detects 'graded as hasan' pattern", () => {
    const found = findHadithGradeClaims("It is graded as hasan by scholars.");
    expect(found.length).toBeGreaterThanOrEqual(1);
  });

  it("detects 'narration is da'if' pattern", () => {
    const found = findHadithGradeClaims("This narration is da'if.");
    expect(found.length).toBeGreaterThanOrEqual(1);
  });

  it("does not flag sahih used as a general adjective without hadith context", () => {
    const found = findHadithGradeClaims("The sahih translation is clear.");
    expect(found).toEqual([]);
  });
});

describe("scanCitations", () => {
  it("returns no findings for clean text without citations", () => {
    const result = scanCitations("Patience is an important virtue in Islam.");
    expect(result.hasFindings).toBe(false);
    expect(result.findings).toEqual([]);
  });

  it("flags Qur'an references not in retrieved list", () => {
    const result = scanCitations("The Qur'an mentions patience at 2:153 and 3:200.");
    expect(result.hasFindings).toBe(true);
    expect(result.findings).toHaveLength(2);
    expect(result.findings.every((f) => f.type === "quran-reference")).toBe(true);
  });

  it("does not flag Qur'an references that were retrieved", () => {
    const result = scanCitations("See 2:255 for Ayat al-Kursi.", [{ surah: 2, ayah: 255 }]);
    expect(result.hasFindings).toBe(false);
  });

  it("flags non-retrieved refs even when one ref was retrieved", () => {
    const result = scanCitations("The Qur'an at 2:255 and also verse 29:69.", [{ surah: 2, ayah: 255 }]);
    expect(result.hasFindings).toBe(true);
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0].type).toBe("quran-reference");
  });

  it("flags hadith collection mentions", () => {
    const result = scanCitations("As recorded in Sahih Bukhari, the Prophet said...");
    expect(result.hasFindings).toBe(true);
    expect(result.findings.some((f) => f.type === "hadith-collection")).toBe(true);
  });

  it("flags hadith grade claims", () => {
    const result = scanCitations("This is a sahih hadith about patience.");
    expect(result.hasFindings).toBe(true);
    expect(result.findings.some((f) => f.type === "hadith-grade")).toBe(true);
  });

  it("flags hadith numbers when hadith retrieval is unavailable", () => {
    const result = scanCitations("See hadith no. 1234 for details.");
    expect(result.findings.some((f) => f.type === "hadith-reference")).toBe(true);
  });

  it("flags specific prophetic attributions even without a collection name", () => {
    const result = scanCitations("The Prophet said that this action is required.");
    expect(result.findings.some((f) => f.type === "hadith-attribution")).toBe(true);
  });

  it("flags all three finding types at once", () => {
    const text = "See 2:153. In Sahih Bukhari, a sahih hadith states...";
    const result = scanCitations(text);
    expect(result.findings.length).toBeGreaterThanOrEqual(3);
    const types = new Set(result.findings.map((f) => f.type));
    expect(types.has("quran-reference")).toBe(true);
    expect(types.has("hadith-collection")).toBe(true);
    expect(types.has("hadith-grade")).toBe(true);
  });

  it("includes a snippet and reason for each finding", () => {
    const result = scanCitations("As mentioned in the Qur'an at 2:153, Allah is with the patient.");
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0].snippet.length).toBeGreaterThan(0);
    expect(result.findings[0].reason).toContain("2:153");
    expect(result.findings[0].reason).toContain("not retrieved");
  });
});

describe("buildSafetyNotice", () => {
  it("returns empty string when no findings", () => {
    expect(buildSafetyNotice([])).toBe("");
  });

  it("mentions Quran references for quran-reference findings", () => {
    const notice = buildSafetyNotice([
      { type: "quran-reference", snippet: "2:153", reason: "test" },
    ]);
    expect(notice).toContain("Qur'an references could not be verified");
    expect(notice).toContain("qualified scholar");
  });

  it("mentions hadith references for hadith findings", () => {
    const notice = buildSafetyNotice([
      { type: "hadith-collection", snippet: "Bukhari", reason: "test" },
    ]);
    expect(notice).toContain("hadith references could not be verified");
  });

  it("combines both types", () => {
    const notice = buildSafetyNotice([
      { type: "quran-reference", snippet: "2:153", reason: "test" },
      { type: "hadith-grade", snippet: "sahih hadith", reason: "test" },
    ]);
    expect(notice).toContain("Qur'an references");
    expect(notice).toContain("hadith references");
  });
});
