import { describe, expect, it } from "vitest";
import { createSourceSubmission } from "../submission";

describe("review-gated knowledge intake", () => {
  it("always creates pending, unapproved submissions", () => {
    const submission = createSourceSubmission({ title: "Official timetable", url: "https://example.org/timetable", kind: "official_zakaria", language: "English", submittedAt: "2026-11-28T12:00:00Z" });
    expect(submission).toMatchObject({ status: "pending_review", approvalRequired: true, submittedBy: "user" });
  });
  it("rejects non-HTTPS and unsupported categories", () => {
    const base = { title: "Source", url: "http://example.org", kind: "educational", language: "English", submittedAt: "2026-11-28T12:00:00Z" };
    expect(() => createSourceSubmission(base)).toThrow();
    expect(() => createSourceSubmission({ ...base, url: "https://example.org", kind: "unreviewed" })).toThrow();
  });
});
