import { describe, it, expect } from "vitest";
import {
  retrieveKnowledge,
  getModuleStatus,
  getVerifiedModuleStatus,
  countVerifiedDocuments,
  isVerified,
  hasValidProvenance,
} from "../retrieval";
import type { KnowledgeDocument, KnowledgeModuleMap } from "../types";

function makeDoc(overrides: Partial<KnowledgeDocument> = {}): KnowledgeDocument {
  return {
    id: "doc-1",
    title: "Five Pillars of Islam",
    content: "The five pillars are Shahada, Salah, Zakat, Sawm, and Hajj.",
    category: "islamic",
    provenance: "general-islamic",
    sourceTitle: "Verified Islamic Reference",
    sourceReference: { kind: "text", reference: "Approved reference record REF-001" },
    verificationStatus: "verified",
    approved: true,
    approvedBy: "Scholar A",
    approvedAt: "2026-01-01T10:00:00.000Z",
    lastCheckedAt: "2026-01-02T10:00:00.000Z",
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
    delete (doc as Partial<KnowledgeDocument>).approvedBy;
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

  it("rejects a document without a traceable source reference", () => {
    const doc = makeDoc();
    delete (doc as Partial<KnowledgeDocument>).sourceReference;
    expect(isVerified(doc)).toBe(false);
  });

  it("rejects an insecure source URL", () => {
    expect(isVerified(makeDoc({
      sourceReference: { kind: "url", url: "http://example.com/source" },
    }))).toBe(false);
  });

  it("rejects a source URL containing credentials", () => {
    expect(isVerified(makeDoc({
      sourceReference: { kind: "url", url: "https://user:pass@example.com/source" },
    }))).toBe(false);
  });

  it("accepts a traceable HTTPS source URL", () => {
    expect(isVerified(makeDoc({
      sourceReference: { kind: "url", url: "https://example.org/source" },
    }))).toBe(true);
  });

  it("rejects missing approval timestamp", () => {
    const doc = makeDoc();
    delete (doc as Partial<KnowledgeDocument>).approvedAt;
    expect(isVerified(doc)).toBe(false);
  });

  it("rejects invalid review timestamp", () => {
    expect(isVerified(makeDoc({ lastCheckedAt: "not-a-date" }))).toBe(false);
  });

  it("rejects review timestamps without an explicit timezone", () => {
    expect(isVerified(makeDoc({ lastCheckedAt: "2026-01-02T10:00:00" }))).toBe(false);
  });

  it("rejects impossible calendar dates", () => {
    expect(isVerified(makeDoc({ lastCheckedAt: "2026-02-30T10:00:00Z" }))).toBe(false);
  });

  it("accepts a valid leap-day timestamp", () => {
    expect(isVerified(makeDoc({ lastCheckedAt: "2024-02-29T10:00:00Z" }))).toBe(true);
  });

  it("rejects a non-leap-year February 29", () => {
    expect(isVerified(makeDoc({ lastCheckedAt: "2025-02-29T10:00:00Z" }))).toBe(false);
  });

  it("rejects timezone offsets beyond ISO 8601's 14-hour limit", () => {
    expect(isVerified(makeDoc({ lastCheckedAt: "2026-01-02T10:00:00+15:00" }))).toBe(false);
  });

  it("accepts a valid timezone offset", () => {
    expect(isVerified(makeDoc({ lastCheckedAt: "2026-01-02T10:00:00+05:30" }))).toBe(true);
  });

  it("rejects missing review timestamp", () => {
    const doc = makeDoc();
    delete (doc as Partial<KnowledgeDocument>).lastCheckedAt;
    expect(isVerified(doc)).toBe(false);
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
  it("accepts matching provenance for islamic category", () => {
    expect(hasValidProvenance(makeDoc({ category: "islamic", provenance: "general-islamic" }))).toBe(true);
  });

  it("accepts matching provenance for zakaria category", () => {
    expect(hasValidProvenance(makeDoc({ category: "zakaria", provenance: "official-zakaria" }))).toBe(true);
  });

  it("accepts matching provenance for rida category", () => {
    expect(hasValidProvenance(makeDoc({ id: "r", category: "rida", provenance: "official-zakaria" }))).toBe(true);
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

  it("accepts matching provenance for community category", () => {
    expect(hasValidProvenance(makeDoc({ id: "c", category: "community", provenance: "official-zakaria" }))).toBe(true);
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
    });
    expect(isVerified(doc)).toBe(false);
    expect(hasValidProvenance(doc)).toBe(true);
  });
});

describe("retrieveKnowledge — empty modules", () => {
  it("returns unavailable when all modules are empty", () => {
    const result = retrieveKnowledge("anything");
    expect(result.status).toBe("unavailable");
    expect(result.documents).toEqual([]);
    expect(result.message).toContain("not currently available");
  });

  it("returns unavailable for a specific category", () => {
    const result = retrieveKnowledge("prayer", "zakaria");
    expect(result.status).toBe("unavailable");
    expect(result.categoriesSearched).toEqual(["zakaria"]);
  });

  it("searches all 8 categories when no category specified", () => {
    const result = retrieveKnowledge("test");
    expect(result.categoriesSearched).toHaveLength(8);
  });
});

function emptyKnowledgeModules(): KnowledgeModuleMap {
  return { islamic: [], quran: [], hadith: [], worship: [], tabligh: [], zakaria: [], rida: [], community: [] };
}

describe("countVerifiedDocuments", () => {
  it("counts only verified records with matching category provenance", () => {
    const modules = emptyKnowledgeModules();
    modules.islamic.push(makeDoc());
    modules.quran.push(makeDoc({ id: "quran-1", category: "quran", provenance: "general-islamic" }));
    modules.hadith.push(makeDoc({ id: "pending-1", category: "hadith", provenance: "general-islamic", verificationStatus: "pending-review" }));
    modules.worship.push(makeDoc({ id: "wrong-source", category: "worship", provenance: "official-zakaria" }));
    const counts = countVerifiedDocuments(modules);
    expect(counts.islamic).toBe(1);
    expect(counts.quran).toBe(1);
    expect(counts.hadith).toBe(0);
    expect(counts.worship).toBe(0);
  });

  it("fails closed when a category module is malformed", () => {
    const modules = emptyKnowledgeModules();
    (modules as unknown as Record<string, unknown>).quran = null;
    (modules as unknown as Record<string, unknown>).hadith = { id: "not-an-array" };
    expect(countVerifiedDocuments(modules)).toEqual({
      islamic: 0, quran: 0, hadith: 0, worship: 0, tabligh: 0, zakaria: 0, rida: 0, community: 0,
    });
  });

  it("does not count missing or whitespace-only record IDs", () => {
    const modules = emptyKnowledgeModules();
    modules.islamic.push(makeDoc({ id: "" }));
    modules.quran.push(makeDoc({ id: "   ", category: "quran", provenance: "general-islamic" }));
    const counts = countVerifiedDocuments(modules);
    expect(counts.islamic).toBe(0);
    expect(counts.quran).toBe(0);
  });

  it("quarantines duplicate IDs across different categories", () => {
    const modules = emptyKnowledgeModules();
    modules.islamic.push(makeDoc({ id: "shared-id" }));
    modules.quran.push(makeDoc({ id: "shared-id", category: "quran", provenance: "general-islamic" }));
    const counts = countVerifiedDocuments(modules);
    expect(counts.islamic).toBe(0);
    expect(counts.quran).toBe(0);
  });
});

describe("getVerifiedModuleStatus", () => {
  it("reports only approved, traceable and correctly attributed records", () => {
    const status = getVerifiedModuleStatus();
    expect(Object.keys(status)).toHaveLength(8);
    expect(Object.values(status).every(count => count === 0)).toBe(true);
  });
});

describe("getModuleStatus", () => {
  it("returns zero counts for all eight empty modules", () => {
    const status = getModuleStatus();
    expect(Object.keys(status)).toHaveLength(8);
    for (const count of Object.values(status)) {
      expect(count).toBe(0);
    }
  });
});
