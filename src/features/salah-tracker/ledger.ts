/**
 * Opt-in, device-only personal Salah log. This is a record of the user's own
 * checkmarks, not a ruling, assessment, mosque attendance log, or prayer time.
 * Retain at most seven Europe/London calendar days and never send it anywhere.
 */
export const SALAH_IDS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type SalahId = typeof SALAH_IDS[number];
export type SalahLedger = { version: 1; enabled: true; days: Record<string, SalahId[]> };
const MAX_LEDGER_BYTES = 4096;
const VALID_IDS = new Set<string>(SALAH_IDS);
const DAY_PATTERN = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
function validCalendarDay(value: string): boolean {
  if (!DAY_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10) === value;
}

export function londonDay(date: Date): string {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) throw new Error('Invalid date');
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', day: '2-digit', month: '2-digit', year: 'numeric'
  }).formatToParts(date);
  const get = (name: string) => parts.find(part => part.type === name)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function recentLondonDays(now: Date, count = 7): string[] {
  if (!Number.isSafeInteger(count) || count < 1 || count > 7) throw new Error('Invalid date window');
  const today = londonDay(now);
  const [year, month, day] = today.split('-').map(Number);
  const base = Date.UTC(year, month - 1, day);
  return Array.from({ length: count }, (_, index) =>
    new Date(base - index * 86_400_000).toISOString().slice(0, 10));
}

export function emptySalahLedger(): SalahLedger { return { version: 1, enabled: true, days: {} }; }

/** Null means disabled OR invalid/corrupted data. No implicit opt-in. */
export function parseSalahLedger(raw: string | null, now = new Date()): SalahLedger | null {
  if (typeof raw !== 'string' || !raw || raw.length > MAX_LEDGER_BYTES) return null;
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return null; }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const item = input as Record<string, unknown>;
  if (item.version !== 1 || item.enabled !== true || !item.days || typeof item.days !== 'object' || Array.isArray(item.days)) return null;
  const all = Object.entries(item.days as Record<string, unknown>);
  if (all.length > 7) return null;
  const allowedDays = new Set(recentLondonDays(now));
  const clean: Record<string, SalahId[]> = {};
  for (const [day, ids] of all) {
    if (!validCalendarDay(day) || !Array.isArray(ids) || ids.length > 5 ||
      ids.some(id => typeof id !== 'string' || !VALID_IDS.has(id)) || new Set(ids).size !== ids.length) return null;
    if (allowedDays.has(day)) clean[day] = SALAH_IDS.filter(id => ids.includes(id));
  }
  return { version: 1, enabled: true, days: clean };
}

export function updateSalahLedger(ledger: SalahLedger, day: string, salah: SalahId, checked: boolean, now = new Date()): SalahLedger {
  if (!recentLondonDays(now).includes(day) || !VALID_IDS.has(salah) || typeof checked !== 'boolean') throw new Error('Invalid Salah selection');
  const valid = parseSalahLedger(JSON.stringify(ledger), now);
  if (!valid) throw new Error('Invalid ledger');
  const current = valid.days[day] ?? [];
  const chosen = checked ? SALAH_IDS.filter(id => id === salah || current.includes(id)) : current.filter(id => id !== salah);
  const days = { ...valid.days };
  if (chosen.length) days[day] = chosen;
  else delete days[day];
  return { version: 1, enabled: true, days };
}

export function serialiseSalahLedger(value: SalahLedger, now = new Date()): string {
  const result = parseSalahLedger(JSON.stringify(value), now);
  if (!result) throw new Error('Invalid Salah ledger');
  return JSON.stringify(result);
}

export function salahStorageKey(accountId: string | null): string {
  if (accountId === null) return 'zakaria-ai.salah.private.v1.guest';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(accountId)) {
    throw new Error('Invalid account identity');
  }
  return `zakaria-ai.salah.private.v1.${accountId.toLowerCase()}`;
}

export function trackedCount(ledger: SalahLedger, day: string): number {
  return Array.isArray(ledger.days[day]) ? ledger.days[day].length : 0;
}
