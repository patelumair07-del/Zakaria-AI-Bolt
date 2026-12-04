import { describe, it, expect } from "vitest";
import {
  retrieveKnowledge,
  getModuleStatus,
  isVerified,
  hasValidProvenance,
} from "../retrieval";
import type { KnowledgeDocument } from "../types";

function makeDoc(overrides: Partial<KnowledgeDocument> = {}): KnowledgeDocument {
  return {
    id: "doc-1",
    title: "Five Pillars of Islam",
    content: "The five pillars are Shahada, Salah, Zakat, Sawm, and Hajj.",
    category: "islamic",
    provenance: "general-islamic",
    sourceTitle: "Verified Islamic Reference",
    sourceReference: { kind: "url", url: "https://example.com/source" },
    lastCheckedAt: "2026-10-24",
    verificationStatus: "verified",
    approved: true,
    approvedBy: "Synthetic Reviewer",
    approvedAt: "2026-12-03T10:00:00.000Z",
    editorialReview: {
      lessonId: "doc-1",
      createdBy: "synthetic-author",
      reviewedContent: "The five pillars are Shahada, Salah, Zakat, Sawm, and Hajj.",
      version: 1,
      status: "approved",
      source: {
        title: "Verified Islamic Reference", authorOrEditor: "Synthetic editor", publisher: "Synthetic publisher",
        edition: "Test edition", publicationYear: 2020, locator: "Chapter 1", identifier: "TEST-001", reference: "https://example.com/source",
        originalLanguage: "Arabic", representation: "translation", translator: "Synthetic translator",
      },
      reviewer: {
        reviewerId: "synthetic-reviewer", displayName: "Synthetic Reviewer",
        qualification: "Test-only qualification", institutionOrAuthority: "Test fixture",
        reviewedAt: "2026-12-03T10:00:00.000Z", decision: "approve",
        rationale: "Synthetic evidence only", evidenceReference: "test://review/1",
      },
      history: [{ version: 1, from: "pending-review", to: "approved", actorId: "synthetic-reviewer",
        occurredAt: "2026-12-03T10:00:00.000Z", note: "Synthetic test approval" }],
    },
    language: "en",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
    ...overrides,
  };
}

describe("isVerified — fail-closed", () => {
  it("accepts a fully valid document", () => {
    expect(isVerified(makeDoc())).toBe(true);
  });

  it("rejects unverified status", () => {
    expect(isVerified(makeDoc({ verificationStatus: "unverified" }))).toBe(false);
  });

  it("rejects pending-review status", () => {
    expect(isVerified(makeDoc({ verificationStatus: "pending-review" }))).toBe(false);
  });

  it("rejects approved=false", () => {
    expect(isVerified(makeDoc({ approved: false }))).toBe(false);
  });

  it("rejects whitespace-only approvedBy", () => {
    expect(isVerified(makeDoc({ approvedBy: "   " }))).toBe(false);
  });

  it("rejects empty sourceTitle", () => {
    expect(isVerified(makeDoc({ sourceTitle: "   " }))).toBe(false);
  });

  it("rejects empty title", () => {
    expect(isVerified(makeDoc({ title: "" }))).toBe(false);
  });

  it("rejects empty content", () => {
    expect(isVerified(makeDoc({ content: "" }))).toBe(false);
  });

  it("rejects undefined approvedBy", () => {
    const doc = makeDoc();
    delete doc.approvedBy;
    expect(isVerified(doc)).toBe(false);
  });

  it("rejects approved=undefined (strict equality, not truthiness)", () => {
    const doc = makeDoc();
    delete (doc as Partial<KnowledgeDocument>).approved;
    expect(isVerified(doc)).toBe(false);
  });

  it("rejects a document with a source URL but no approval", () => {
    const doc = makeDoc({
      approved: false,
      sourceReference: { kind: "url", url: "https://example.com/source" },
    });
    expect(isVerified(doc)).toBe(false);
  });

  it("accepts a document without sourceReference (URL not required)", () => {
    const doc = makeDoc();
    delete doc.sourceReference;
    expect(isVerified(doc)).toBe(true);
  });

  it("rejects a document with sourceReference but unverified status", () => {
    const doc = makeDoc({
      verificationStatus: "pending-review",
      sourceReference: { kind: "url", url: "https://example.com" },
    });
    expect(isVerified(doc)).toBe(false);
  });
});

describe("hasValidProvenance", () => {
  it("accepts matching provenance for islamic category with HTTPS source and review date", () => {
    expect(hasValidProvenance(makeDoc({ category: "islamic", provenance: "general-islamic" }))).toBe(true);
  });

  it("fails closed when a record has no source reference or review date", () => {
    expect(hasValidProvenance(makeDoc({ sourceReference: undefined }))).toBe(false);
    expect(hasValidProvenance(makeDoc({ lastCheckedAt: undefined }))).toBe(false);
  });

  it("rejects insecure, malformed, or empty source URLs", () => {
    expect(hasValidProvenance(makeDoc({ sourceReference: { kind: "url", url: "http://example.com" } }))).toBe(false);
    expect(hasValidProvenance(makeDoc({ sourceReference: { kind: "url", url: "not-a-url" } }))).toBe(false);
    expect(hasValidProvenance(makeDoc({ sourceReference: { kind: "url", url: "   " } }))).toBe(false);
  });

  it("accepts text citations only for Tabligh records and rejects empty citations", () => {
    expect(hasValidProvenance(makeDoc({ category: "tabligh", provenance: "tabligh", sourceReference: { kind: "text", reference: "Qur'an 16:125" } }))).toBe(true);
    expect(hasValidProvenance(makeDoc({ sourceReference: { kind: "text", reference: "Qur'an 16:125" } }))).toBe(false);
    expect(hasValidProvenance(makeDoc({ category: "tabligh", provenance: "tabligh", sourceReference: { kind: "text", reference: "   " } }))).toBe(false);
  });

  it("rejects non-canonical checked dates and unsafe URL components", () => {
    expect(hasValidProvenance(makeDoc({ lastCheckedAt: "2026-02-30" }))).toBe(false);
    for (const url of [
      "https://user:pass@example.com/source",
      "https://example.com:8443/source",
      "https://example.com/source?redirect=other",
      "https://example.com/source#fragment",
    ]) {
      expect(hasValidProvenance(makeDoc({ sourceReference: { kind: "url", url } }))).toBe(false);
    }
  });

  it("accepts matching provenance for zakaria category only with an official source URL", () => {
    expect(hasValidProvenance(makeDoc({ category: "zakaria", provenance: "official-zakaria", lastCheckedAt: "2026-10-22", sourceReference: { kind: "url", url: "https://www.zakariamasjid.org.uk/about-us" } }))).toBe(true);
  });

  it("retrieves independently sourced Rida school records without relabelling them as mosque information", () => {
    const result = retrieveKnowledge("Rida Boys High School", "rida");
    expect(result.status).toBe("found");
    const school = result.documents.find((doc) => doc.id === "rida-boys-high-school-profile");
    expect(school).toBeDefined();
    expect(school?.provenance).toBe("official-rida");
    expect(school?.sourceReference).toEqual({ kind: "url", url: "https://rbhs.org.uk/" });
  });

  it("accepts matching provenance for rida category only with an allowlisted official source URL", () => {
    expect(hasValidProvenance(makeDoc({ id: "r", category: "rida", provenance: "official-zakaria", lastCheckedAt: "2026-10-24", sourceReference: { kind: "url", url: "https://www.zakariamasjid.org.uk/about-us" } }))).toBe(true);
    expect(hasValidProvenance(makeDoc({ id: "rb", category: "rida", provenance: "official-rida", lastCheckedAt: "2026-10-24", sourceReference: { kind: "url", url: "https://rbhs.org.uk/" } }))).toBe(true);
    expect(hasValidProvenance(makeDoc({ id: "rg", category: "rida", provenance: "official-rida", lastCheckedAt: "2026-10-24", sourceReference: { kind: "url", url: "https://rghs.org.uk/" } }))).toBe(true);
    expect(hasValidProvenance(makeDoc({ id: "bad", category: "rida", provenance: "official-rida", lastCheckedAt: "2026-10-24", sourceReference: { kind: "url", url: "https://example.com/" } }))).toBe(false);
  });

  it("accepts matching provenance for tabligh category", () => {
    expect(hasValidProvenance(makeDoc({ id: "t", category: "tabligh", provenance: "tabligh" }))).toBe(true);
  });

  it("rejects mismatched provenance (zakaria with general-islamic)", () => {
    expect(hasValidProvenance(makeDoc({ category: "zakaria", provenance: "general-islamic" }))).toBe(false);
  });

  it("rejects mismatched provenance (islamic with official-zakaria)", () => {
    expect(hasValidProvenance(makeDoc({ category: "islamic", provenance: "official-zakaria" }))).toBe(false);
  });

  it("rejects mismatched provenance (quran with official-zakaria)", () => {
    expect(hasValidProvenance(makeDoc({ id: "q", category: "quran", provenance: "official-zakaria" }))).toBe(false);
  });

  it("accepts matching provenance for hadith category", () => {
    expect(hasValidProvenance(makeDoc({ id: "h", category: "hadith", provenance: "general-islamic" }))).toBe(true);
  });

  it("accepts matching provenance for worship category", () => {
    expect(hasValidProvenance(makeDoc({ id: "w", category: "worship", provenance: "general-islamic" }))).toBe(true);
  });

  it("accepts matching provenance for community category only with an official source URL", () => {
    expect(hasValidProvenance(makeDoc({ id: "c", category: "community", provenance: "official-zakaria", lastCheckedAt: "2026-10-22", sourceReference: { kind: "url", url: "https://www.zakariamasjid.org.uk/about-us" } }))).toBe(true);
  });

  it("rejects mismatched provenance (community with general-islamic)", () => {
    expect(hasValidProvenance(makeDoc({ id: "c2", category: "community", provenance: "general-islamic" }))).toBe(false);
  });

  it("rejects mismatched provenance (rida with tabligh)", () => {
    expect(hasValidProvenance(makeDoc({ id: "r2", category: "rida", provenance: "tabligh" }))).toBe(false);
  });

  it("combined gate: verified Zakaria doc with wrong provenance fails both filters", () => {
    const doc = makeDoc({
      category: "zakaria",
      provenance: "general-islamic",
    });
    expect(isVerified(doc)).toBe(true);
    expect(hasValidProvenance(doc)).toBe(false);
  });

  it("combined gate: unverified Zakaria doc with correct provenance fails isVerified", () => {
    const doc = makeDoc({
      category: "zakaria",
      provenance: "official-zakaria",
      verificationStatus: "pending-review",
      lastCheckedAt: "2026-10-22",
      sourceReference: { kind: "url", url: "https://www.zakariamasjid.org.uk/about-us" },
    });
    expect(isVerified(doc)).toBe(false);
    expect(hasValidProvenance(doc)).toBe(true);
  });

  it("rejects official provenance without a source URL or checked date", () => {
    expect(hasValidProvenance(makeDoc({ category: "zakaria", provenance: "official-zakaria", sourceReference: undefined }))).toBe(false);
    expect(hasValidProvenance(makeDoc({ category: "zakaria", provenance: "official-zakaria", lastCheckedAt: undefined, sourceReference: { kind: "url", url: "https://www.zakariamasjid.org.uk/about-us" } }))).toBe(false);
  });
});

describe("retrieveKnowledge — source-reviewed records", () => {
  it("returns unavailable when no verified document matches", () => {
    const result = retrieveKnowledge("xyzzy no matching local record");
    expect(result.status).toBe("unavailable");
    expect(result.documents).toEqual([]);
    expect(result.message).toContain("not currently available");
  });

  it("retrieves official contact information from common wording", () => {
    const result = retrieveKnowledge("What is the phone number and address?");
    expect(result.status).toBe("found");
    expect(result.documents[0]?.id).toBe("zakaria-contact-and-addresses");
    expect(result.documents[0]?.sourceReference?.kind).toBe("url");
  });

  it("retrieves the live timetable guidance rather than hard-coded prayer times", () => {
    const result = retrieveKnowledge("What are the prayer times today?", "zakaria");
    expect(result.status).toBe("found");
    expect(result.documents[0]?.id).toBe("zakaria-prayer-timetable-source");
    expect(result.documents[0]?.content).toContain("no fixed prayer or Jumu'ah times");
  });

  it("retrieves Tabligh-specific guidance without inventing schedules", () => {
    const result = retrieveKnowledge("How do I join Tabligh jamaat?");
    expect(result.status).toBe("found");
    expect(result.documents.some((doc) => doc.id === "zakaria-tabligh-enquiry")).toBe(true);
    expect(result.documents.find((doc) => doc.id === "zakaria-tabligh-enquiry")?.content).toContain("Do not invent those details");
  });

  it("retrieves the official WhatsApp page without exposing unverified invite links", () => {
    const result = retrieveKnowledge("How do I join the official WhatsApp group?");
    expect(result.status).toBe("found");
    const record = result.documents.find((doc) => doc.id === "zakaria-official-whatsapp-channel-info");
    expect(record).toBeDefined();
    expect(record?.content).toContain("suspicious third-party injected links");
    expect(record?.sourceReference?.kind).toBe("url");
  });

  it("retrieves event source guidance without inventing dates or speakers", () => {
    const result = retrieveKnowledge("What event is happening tonight?");
    expect(result.status).toBe("found");
    const record = result.documents.find((doc) => doc.id === "zakaria-current-events-source");
    expect(record).toBeDefined();
    expect(record?.content).toContain("cannot confirm the next event");
  });

  it("retrieves safe Shahada and funeral enquiry routes", () => {
    const shahada = retrieveKnowledge("I want to take Shahada", "zakaria");
    const funeral = retrieveKnowledge("Who do I contact about a Janazah funeral?", "zakaria");
    expect(shahada.documents.some((doc) => doc.id === "zakaria-shahada-enquiry")).toBe(true);
    expect(funeral.documents.some((doc) => doc.id === "zakaria-funeral-enquiry")).toBe(true);
  });

  it("keeps source provenance valid and every official record source-linked", () => {
    const result = retrieveKnowledge("services", "zakaria");
    expect(result.status).toBe("found");
    for (const doc of result.documents) {
      expect(isVerified(doc)).toBe(true);
      expect(hasValidProvenance(doc)).toBe(true);
      expect(doc.sourceReference?.kind).toBe("url");
    }
  });


  it("retrieves separate Rida Boys and Rida Girls profiles with official source links", () => {
    const boys = retrieveKnowledge("Rida Boys High School contact", "rida");
    const girls = retrieveKnowledge("Rida Girls High School admissions", "rida");
    expect(boys.documents.some((doc) => doc.id === "rida-boys-high-school-profile")).toBe(true);
    expect(girls.documents.some((doc) => doc.id === "rida-girls-high-school-profile")).toBe(true);
    expect(boys.documents.find((doc) => doc.id === "rida-boys-high-school-profile")?.sourceReference).toEqual({ kind: "url", url: "https://rbhs.org.uk/" });
    expect(girls.documents.find((doc) => doc.id === "rida-girls-high-school-profile")?.sourceReference).toEqual({ kind: "url", url: "https://rghs.org.uk/" });
  });

  it("retrieves Madrasah, SEND and adult education guidance without asserting current schedules", () => {
    const madrasah = retrieveKnowledge("Zakaria Madrasah Hifz classes", "zakaria");
    const send = retrieveKnowledge("SEND Madrasah", "zakaria");
    const adult = retrieveKnowledge("Sanatain adult Islamic classes", "community");
    expect(madrasah.documents.some((doc) => doc.id === "zakaria-madrasah-learning-pathways")).toBe(true);
    expect(send.documents.some((doc) => doc.id === "zakaria-send-madrasah-enquiry")).toBe(true);
    expect(adult.documents.some((doc) => doc.id === "zakaria-sanatain-adult-islamic-education")).toBe(true);
    expect(send.documents.find((doc) => doc.id === "zakaria-send-madrasah-enquiry")?.content).toContain("confirm whether the provision is currently running");
  });

  it("retrieves da'wah learning with Qur'an and hadith references", () => {
    const dawah = retrieveKnowledge("How should I give dawah with wisdom?", "tabligh");
    expect(dawah.status).toBe("found");
    expect(dawah.documents.some((doc) => doc.id === "tabligh-dawah-quran-guidance")).toBe(true);
    expect(dawah.documents.find((doc) => doc.id === "tabligh-dawah-quran-guidance")?.sourceReference).toEqual({ kind: "text", reference: "Qur'an 16:125; Qur'an 12:108" });
  });

  it("retrieves the Six Points individually with the correct framework caveat", () => {
    const cases = [
      ["Explain Imaan and Kalimah", "tabligh-six-point-imaan-kalimah"],
      ["Explain Salah in the six points", "tabligh-six-point-salah"],
      ["Explain Ilm and Dhikr", "tabligh-six-point-ilm-dhikr"],
      ["What is Ikram-ul-Muslimeen?", "tabligh-six-point-ikram-muslimeen"],
      ["What is Ikhlas-e-Niyyat?", "tabligh-six-point-ikhlas-niyyah"],
      ["Explain Da'wah and Tabligh", "tabligh-six-point-dawah-tabligh"],
      ["What is Da'wat-e-Illallah?", "tabligh-six-point-dawah-tabligh"],
      ["Explain Da’wat e Illallah", "tabligh-six-point-dawah-tabligh"],
      ["What is Da'wah?", "tabligh-six-point-dawah-tabligh"],
    ] as const;
    for (const [question, expectedId] of cases) {
      const result = retrieveKnowledge(question, "tabligh");
      expect(result.status, question).toBe("found");
      expect(result.documents.some((doc) => doc.id === expectedId), question).toBe(true);
    }
    const overview = retrieveKnowledge("What are the Six Points of Tabligh?", "tabligh");
    expect(overview.documents.some((doc) => doc.id === "tabligh-six-points-overview")).toBe(true);
    expect(overview.documents.find((doc) => doc.id === "tabligh-six-points-overview")?.content).toContain("not the Five Pillars of Islam");
  });

  it("retrieves each of the Five Masjid A'maals and avoids claiming local schedules", () => {
    const cases = [
      ["What is the monthly three-day jamaat?", "tabligh-five-amaal-monthly-jamaat"],
      ["What is weekly Umumi Gasht?", "tabligh-five-amaal-weekly-gasht"],
      ["What is daily Ta'leem at home?", "tabligh-five-amaal-daily-taleem"],
      ["What is the daily Da'wah effort?", "tabligh-five-amaal-daily-dawah"],
      ["What is daily Mashwara?", "tabligh-five-amaal-daily-mashwara"],
    ] as const;
    for (const [question, expectedId] of cases) {
      const result = retrieveKnowledge(question, "tabligh");
      expect(result.status, question).toBe("found");
      expect(result.documents.some((doc) => doc.id === expectedId), question).toBe(true);
    }
    const overview = retrieveKnowledge("What are the Five Masjid A'maals?", "tabligh");
    expect(overview.documents.some((doc) => doc.id === "tabligh-five-masjid-amaals-overview")).toBe(true);
    expect(overview.documents.find((doc) => doc.id === "tabligh-five-masjid-amaals-overview")?.content).toContain("not, by themselves, universally obligatory");
  });

  it("searches all 8 categories when no category is specified", () => {
    const result = retrieveKnowledge("test");
    expect(result.categoriesSearched).toHaveLength(8);
  });

  it("caps the result count to protect callers from unbounded requests", () => {
    const result = retrieveKnowledge("What is the phone number and address?", undefined, 9999);
    expect(result.documents.length).toBeLessThanOrEqual(10);
  });

  it("normalizes invalid result limits to the default limit", () => {
    const defaultResult = retrieveKnowledge("What is the phone number and address?");
    const invalidResult = retrieveKnowledge("What is the phone number and address?", undefined, Number.NaN);
    expect(invalidResult.documents.map((doc) => doc.id)).toEqual(defaultResult.documents.map((doc) => doc.id));
  });

  it("fails closed for an unknown runtime category rather than throwing", () => {
    const result = retrieveKnowledge("address", "not-a-real-category" as never);
    expect(result.status).toBe("unavailable");
    expect(result.documents).toEqual([]);
    expect(result.message).toContain("not recognised");
  });

  it("returns stable ordering for equally relevant records", () => {
    const first = retrieveKnowledge("What are the prayer times today?", "zakaria");
    const second = retrieveKnowledge("What are the prayer times today?", "zakaria");
    expect(first.documents.map((doc) => doc.id)).toEqual(second.documents.map((doc) => doc.id));
  });

  it("treats a non-string runtime question as empty input without throwing", () => {
    const result = retrieveKnowledge(null as never);
    expect(result.status).toBe("unavailable");
    expect(result.documents).toEqual([]);
  });

  it("clamps zero and negative result limits to one", () => {
    const zero = retrieveKnowledge("What is the phone number and address?", undefined, 0);
    const negative = retrieveKnowledge("What is the phone number and address?", undefined, -20);
    expect(zero.documents).toHaveLength(1);
    expect(negative.documents).toHaveLength(1);
  });

  it("uses the default limit for infinite result limits", () => {
    const normal = retrieveKnowledge("What is the phone number and address?");
    const infinite = retrieveKnowledge("What is the phone number and address?", undefined, Number.POSITIVE_INFINITY);
    expect(infinite.documents.map((doc) => doc.id)).toEqual(normal.documents.map((doc) => doc.id));
  });

  it("fails closed when category is a non-string runtime value", () => {
    const result = retrieveKnowledge("address", { category: "zakaria" } as never);
    expect(result.status).toBe("unavailable");
    expect(result.documents).toEqual([]);
    expect(result.message).toContain("not recognised");
  });
});

describe("getModuleStatus", () => {
  it("reports populated official Zakaria/community modules and leaves uncurated modules empty", () => {
    const status = getModuleStatus();
    expect(Object.keys(status)).toHaveLength(8);
    expect(status.zakaria).toBeGreaterThanOrEqual(7);
    expect(status.community).toBeGreaterThanOrEqual(4);
    expect(status.rida).toBeGreaterThanOrEqual(4);
    expect(status.tabligh).toBeGreaterThanOrEqual(3);
    expect(status.islamic).toBe(0);
    expect(status.quran).toBe(0);
    expect(status.hadith).toBe(0);
    expect(status.worship).toBe(0);
    for (const category of ["islamic", "quran", "hadith", "worship"] as const) {
      const result = retrieveKnowledge("test", category);
      expect(result.status, category).toBe("unavailable");
      expect(result.documents, category).toEqual([]);
    }
  });
});
