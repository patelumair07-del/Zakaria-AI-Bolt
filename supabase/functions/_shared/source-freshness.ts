/**
 * Shared freshness gate for official local information used by both the
 * browser knowledge explorer and the server-side AI retrieval path.
 * A source-review date is not permanent approval.
 */
export const MAX_OFFICIAL_SOURCE_AGE_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isOfficialSourceReviewFresh(lastCheckedAt: unknown, now: number = Date.now()): boolean {
  if (typeof lastCheckedAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(lastCheckedAt)) return false;
  const checked = new Date(lastCheckedAt + "T00:00:00Z");
  const nowDate = new Date(now);
  if (!Number.isFinite(checked.getTime()) || checked.toISOString().slice(0, 10) !== lastCheckedAt ||
      !Number.isFinite(nowDate.getTime())) return false;
  const current = new Date(nowDate.toISOString().slice(0, 10) + "T00:00:00Z");
  const ageDays = (current.getTime() - checked.getTime()) / DAY_MS;
  return ageDays >= 0 && ageDays <= MAX_OFFICIAL_SOURCE_AGE_DAYS;
}
