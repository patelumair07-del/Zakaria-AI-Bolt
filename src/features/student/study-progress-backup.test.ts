import { describe, expect, it } from "vitest";
import { emptyPracticeChecks } from "./progress-storage";
import {
  applyStudyProgressBackup,
  createStudyProgressBackup,
  parseStudyProgressBackup,
  STUDY_PROGRESS_BACKUP_FORMAT,
  STUDY_PROGRESS_BACKUP_MAX_BYTES,
  STUDY_PROGRESS_BACKUP_SCHEMA_VERSION,
} from "./study-progress-backup";

const timestamp = "2026-12-08T10:00:00.000Z";
function sampleChecks() {
  return {
    hifz: [true, false, true],
    alim: [false, true, false],
    sanatayn: [true, true, false],
    foundations: [false, false, true],
  };
}
function backupJson(change?: (value: Record<string, unknown>) => void) {
  const value: Record<string, unknown> = {
    format: STUDY_PROGRESS_BACKUP_FORMAT,
    schemaVersion: STUDY_PROGRESS_BACKUP_SCHEMA_VERSION,
    exportedAt: timestamp,
    courses: sampleChecks(),
  };
  change?.(value);
  return JSON.stringify(value);
}

describe("portable Student Study Hub progress backup", () => {
  it("uses an explicit versioned format", () => {
    expect(STUDY_PROGRESS_BACKUP_FORMAT).toBe("zakaria-ai-study-progress-backup");
    expect(STUDY_PROGRESS_BACKUP_SCHEMA_VERSION).toBe(1);
  });

  it("round-trips all four independent course checklists", () => {
    const backup = createStudyProgressBackup(sampleChecks(), timestamp);
    expect(parseStudyProgressBackup(JSON.stringify(backup))).toEqual({
      exportedAt: timestamp,
      courses: sampleChecks(),
    });
  });

  it("exports a clean copy rather than retaining caller-owned arrays", () => {
    const input = sampleChecks();
    const backup = createStudyProgressBackup(input, timestamp);
    input.hifz[0] = false;
    expect(backup.courses.hifz[0]).toBe(true);
  });

  it("accepts an all-empty checklist and all twelve completed checks", () => {
    expect(parseStudyProgressBackup(JSON.stringify(createStudyProgressBackup(emptyPracticeChecks(), timestamp))).courses)
      .toEqual(emptyPracticeChecks());
    const complete = emptyPracticeChecks();
    for (const track of Object.keys(complete) as Array<keyof typeof complete>) complete[track] = [true, true, true];
    expect(Object.values(createStudyProgressBackup(complete).courses).flat().every(Boolean)).toBe(true);
  });

  it("accepts UTF-8 payloads only within the byte limit", () => {
    expect(STUDY_PROGRESS_BACKUP_MAX_BYTES).toBe(4096);
    expect(() => parseStudyProgressBackup(" ".repeat(4097))).toThrow(/too large/i);
  });

  it("rejects malformed JSON and non-object roots", () => {
    expect(() => parseStudyProgressBackup("{")).toThrow(/valid JSON/i);
    expect(() => parseStudyProgressBackup("[]")).toThrow(/valid Zakaria AI/i);
    expect(() => parseStudyProgressBackup("null")).toThrow(/valid Zakaria AI/i);
  });

  it("rejects non-string input", () => {
    expect(() => parseStudyProgressBackup(null as unknown as string)).toThrow(/valid Zakaria AI/i);
  });

  it("rejects extra, missing or unsupported root fields", () => {
    expect(() => parseStudyProgressBackup(backupJson(value => { value.extra = true; }))).toThrow(/format or version/i);
    expect(() => parseStudyProgressBackup(backupJson(value => { delete value.courses; }))).toThrow(/format or version/i);
    expect(() => parseStudyProgressBackup(backupJson(value => { value.schemaVersion = 2; }))).toThrow(/format or version/i);
    expect(() => parseStudyProgressBackup(backupJson(value => { value.format = "other"; }))).toThrow(/format or version/i);
  });

  it("rejects non-canonical timestamps", () => {
    expect(() => parseStudyProgressBackup(backupJson(value => { value.exportedAt = "yesterday"; }))).toThrow(/timestamp/i);
    expect(() => parseStudyProgressBackup(backupJson(value => { value.exportedAt = "2026-12-08"; }))).toThrow(/timestamp/i);
    expect(() => createStudyProgressBackup(sampleChecks(), "2026-12-08")).toThrow(/timestamp/i);
  });

  it("rejects extra, missing and malformed course checklists", () => {
    expect(() => parseStudyProgressBackup(backupJson(value => {
      (value.courses as Record<string, unknown>).extra = [false, false, false];
    }))).toThrow(/12 valid course checkmarks/i);
    expect(() => parseStudyProgressBackup(backupJson(value => {
      delete (value.courses as Record<string, unknown>).hifz;
    }))).toThrow(/12 valid course checkmarks/i);
    expect(() => parseStudyProgressBackup(backupJson(value => {
      (value.courses as Record<string, unknown>).hifz = [true, false];
    }))).toThrow(/12 valid course checkmarks/i);
    expect(() => parseStudyProgressBackup(backupJson(value => {
      (value.courses as Record<string, unknown>).hifz = [true, 1, false];
    }))).toThrow(/12 valid course checkmarks/i);
  });

  it("rejects null and prototype-shaped course records", () => {
    expect(() => parseStudyProgressBackup(backupJson(value => { value.courses = null; })))
      .toThrow(/12 valid course checkmarks/i);
    const polluted = JSON.parse(backupJson()) as { courses: Record<string, unknown> };
    Object.defineProperty(polluted.courses, "__proto__", {
      value: { polluted: true }, enumerable: true,
    });
    expect(() => parseStudyProgressBackup(JSON.stringify(polluted))).toThrow(/12 valid course checkmarks/i);
  });

  it("rejects malformed in-memory data rather than exporting it", () => {
    expect(() => createStudyProgressBackup({
      ...emptyPracticeChecks(), hifz: [true, false],
    })).toThrow(/invalid/i);
  });
});

describe("study backup restore merge", () => {
  function currentCourses() {
    return Object.fromEntries(
      (["hifz", "alim", "sanatayn", "foundations"] as const).map(track => [track, {
        completed: [false, false, false],
        reference: `${track} private note`,
        journeyCompleted: [true, false],
        cardDecisions: ["again", null],
      }]),
    ) as Record<"hifz" | "alim" | "sanatayn" | "foundations", {
      completed: boolean[];
      reference: string;
      journeyCompleted: boolean[];
      cardDecisions: (string | null)[];
    }>;
  }

  it("replaces only the twelve approved checkmarks", () => {
    const current = currentCourses();
    const restored = applyStudyProgressBackup(current, { courses: sampleChecks() });
    for (const track of Object.keys(sampleChecks()) as Array<keyof ReturnType<typeof sampleChecks>>) {
      expect(restored[track].completed).toEqual(sampleChecks()[track]);
    }
  });

  it("preserves notes, learning-route progress and self-review decisions", () => {
    const current = currentCourses();
    const restored = applyStudyProgressBackup(current, { courses: sampleChecks() });
    for (const track of Object.keys(current) as Array<keyof typeof current>) {
      expect(restored[track].reference).toBe(current[track].reference);
      expect(restored[track].journeyCompleted).toBe(current[track].journeyCompleted);
      expect(restored[track].cardDecisions).toBe(current[track].cardDecisions);
    }
  });

  it("does not mutate current state or retain imported array references", () => {
    const current = currentCourses();
    const before = JSON.stringify(current);
    const incoming = sampleChecks();
    const restored = applyStudyProgressBackup(current, { courses: incoming });
    expect(JSON.stringify(current)).toBe(before);
    expect(restored.hifz.completed).not.toBe(incoming.hifz);
    incoming.hifz[0] = false;
    expect(restored.hifz.completed[0]).toBe(true);
  });
});
