import { describe, expect, it } from "vitest";
import {
  STUDY_PROGRESS_KEY,
  emptyPracticeChecks,
  forgetPracticeProgress,
  normalizePracticeChecks,
  parsePracticeProgress,
  progressKeyForAccount,
  readPracticeProgress,
  savePracticeProgress,
  serializePracticeProgress,
  type ProgressStore,
} from "./progress-storage";

const accountA = "11111111-1111-4111-8111-111111111111";
const accountB = "22222222-2222-4222-8222-222222222222";
const timestamp = 1_797_000_000_000;

function memoryStore(): ProgressStore & { values: Map<string, string> } {
  const values = new Map<string, string>();
  return {
    values,
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
}

function checks() {
  return {
    hifz: [true, false, true],
    alim: [false, true, false],
    sanatayn: [true, true, false],
    foundations: [false, false, true],
  };
}

describe("device-only study progress storage boundaries", () => {
  it("uses a distinct guest key and normalized account-specific keys", () => {
    expect(progressKeyForAccount(null)).toBe(STUDY_PROGRESS_KEY + ".guest");
    expect(progressKeyForAccount(accountA)).toBe(STUDY_PROGRESS_KEY + ".account." + accountA);
    expect(progressKeyForAccount(accountA.toUpperCase())).toBe(progressKeyForAccount(accountA));
    expect(progressKeyForAccount(accountA)).not.toBe(progressKeyForAccount(accountB));
  });

  it("rejects malformed account identities instead of using a shared fallback key", () => {
    for (const value of ["", "guest", "not-a-uuid", "11111111-1111-4111-8111-11111111111"]) {
      expect(() => progressKeyForAccount(value)).toThrow(/Invalid account identity/i);
    }
  });

  it("normalizes exact boolean-only checklists into defensive copies", () => {
    const source = checks();
    const normalized = normalizePracticeChecks(source);
    expect(normalized).toEqual(source);
    expect(normalized?.hifz).not.toBe(source.hifz);
    source.hifz[0] = false;
    expect(normalized?.hifz[0]).toBe(true);
  });

  it("rejects missing, extra, malformed and non-boolean checklist entries", () => {
    expect(normalizePracticeChecks(null)).toBeNull();
    expect(normalizePracticeChecks([])).toBeNull();
    expect(normalizePracticeChecks({ ...checks(), extra: [false, false, false] })).toBeNull();
    expect(normalizePracticeChecks({ ...checks(), hifz: [true, false] })).toBeNull();
    expect(normalizePracticeChecks({ ...checks(), hifz: [true, 1, false] })).toBeNull();
  });

  it("rejects sparse checklist arrays instead of silently skipping empty slots", () => {
    const sparse = new Array(3) as boolean[];
    sparse[0] = true;
    sparse[2] = false;
    expect(normalizePracticeChecks({ ...checks(), hifz: sparse })).toBeNull();
    expect(() => serializePracticeProgress({ ...checks(), hifz: sparse }, timestamp))
      .toThrow(/Invalid study checkmarks/i);
    const storage = memoryStore();
    expect(savePracticeProgress(storage, accountA, { ...checks(), hifz: sparse }, timestamp)).toBe(false);
    expect(readPracticeProgress(storage, accountA)).toBeNull();
  });

  it("rejects custom iterators that disguise missing checklist indices", () => {
    const disguised = new Array(3) as boolean[] & { [Symbol.iterator]: () => Iterator<boolean> };
    disguised[Symbol.iterator] = function* () { yield true; yield false; yield true; };
    expect(normalizePracticeChecks({ ...checks(), hifz: disguised })).toBeNull();

    const inheritedIndex = [true, , true] as boolean[];
    Object.setPrototypeOf(inheritedIndex, Object.assign(Object.create(Array.prototype), { 1: false }));
    expect(Array.isArray(inheritedIndex)).toBe(true);
    expect(normalizePracticeChecks({ ...checks(), hifz: inheritedIndex })).toBeNull();
  });

  it("rejects checklist fields inherited from an untrusted custom prototype", () => {
    const inherited = Object.create({ hifz: [true, false, true] }) as Record<string, unknown>;
    inherited.alim = [false, true, false];
    inherited.sanatayn = [true, true, false];
    inherited.foundations = [false, false, true];
    inherited.extra = [false, false, false];
    expect(Object.keys(inherited)).toHaveLength(4);
    expect(normalizePracticeChecks(inherited)).toBeNull();
  });

  it("serializes and parses only the versioned consent-bearing record", () => {
    const raw = serializePracticeProgress(checks(), timestamp);
    expect(parsePracticeProgress(raw)).toEqual({
      version: 1,
      consent: true,
      savedAt: timestamp,
      courses: checks(),
    });
  });

  it("rejects invalid timestamps and malformed or oversized stored records", () => {
    for (const invalid of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, Number.NaN]) {
      expect(() => serializePracticeProgress(checks(), invalid)).toThrow(/Invalid study checkmarks/i);
    }
    expect(parsePracticeProgress("{")).toBeNull();
    expect(parsePracticeProgress(" ".repeat(1201))).toBeNull();
    expect(parsePracticeProgress(JSON.stringify({ version: 2, consent: true, savedAt: timestamp, courses: checks() }))).toBeNull();
    expect(parsePracticeProgress(JSON.stringify({ version: 1, consent: false, savedAt: timestamp, courses: checks() }))).toBeNull();
  });

  it("isolates guest, account A and account B records", () => {
    const storage = memoryStore();
    const guest = emptyPracticeChecks();
    const a = checks();
    const b = { ...checks(), hifz: [false, false, false] };
    expect(savePracticeProgress(storage, null, guest, timestamp)).toBe(true);
    expect(savePracticeProgress(storage, accountA, a, timestamp + 1)).toBe(true);
    expect(savePracticeProgress(storage, accountB, b, timestamp + 2)).toBe(true);
    expect(readPracticeProgress(storage, null)?.courses).toEqual(guest);
    expect(readPracticeProgress(storage, accountA)?.courses).toEqual(a);
    expect(readPracticeProgress(storage, accountB)?.courses).toEqual(b);
  });

  it("does not fall back to guest progress when an account record is missing", () => {
    const storage = memoryStore();
    savePracticeProgress(storage, null, checks(), timestamp);
    expect(readPracticeProgress(storage, accountA)).toBeNull();
  });

  it("reports failed reads and writes without claiming persistence", () => {
    const throwing: ProgressStore = {
      getItem() { throw new Error("blocked"); },
      setItem() { throw new Error("blocked"); },
      removeItem() { throw new Error("blocked"); },
    };
    expect(readPracticeProgress(throwing, accountA)).toBeNull();
    expect(savePracticeProgress(throwing, accountA, checks(), timestamp)).toBe(false);
    expect(forgetPracticeProgress(throwing, accountA)).toBe(false);
  });

  it("detects storage implementations that silently ignore writes", () => {
    const silent: ProgressStore = {
      getItem() { return null; },
      setItem() {},
      removeItem() {},
    };
    expect(savePracticeProgress(silent, accountA, checks(), timestamp)).toBe(false);
  });

  it("verifies consent withdrawal actually removed only the selected account record", () => {
    const storage = memoryStore();
    savePracticeProgress(storage, accountA, checks(), timestamp);
    savePracticeProgress(storage, accountB, checks(), timestamp + 1);
    expect(forgetPracticeProgress(storage, accountA)).toBe(true);
    expect(readPracticeProgress(storage, accountA)).toBeNull();
    expect(readPracticeProgress(storage, accountB)).not.toBeNull();
  });

  it("does not remove another account's record when guest progress is forgotten", () => {
    const storage = memoryStore();
    savePracticeProgress(storage, null, checks(), timestamp);
    savePracticeProgress(storage, accountA, checks(), timestamp + 1);
    expect(forgetPracticeProgress(storage, null)).toBe(true);
    expect(readPracticeProgress(storage, null)).toBeNull();
    expect(readPracticeProgress(storage, accountA)).not.toBeNull();
  });
});
