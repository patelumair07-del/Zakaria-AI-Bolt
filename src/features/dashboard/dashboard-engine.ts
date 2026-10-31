/** Fail-closed helpers for the local prayer and weather dashboard.
 * No defaults are prayer times: callers must provide source-verified data.
 */
export type PrayerKey = "fajr" | "zuhr" | "asr" | "maghrib" | "isha" | "jumuah";
export type DailyPrayerKey = Exclude<PrayerKey, "jumuah">;
export type JamaatTimes = Record<DailyPrayerKey, string> & {
  /** Null means the source did NOT publish a Jumu'ah time. Never guess it. */
  jumuah: string | null;
  serviceDate: string;
  sourceLabel: string;
  /** Optional only for legacy callers. Live public timetable checks require this. */
  sourceUrl?: string;
  evidenceKind?: "parsed-public-website-table";
  mosqueApproval?: "not-confirmed";
  verifiedAt: string;
  fetchedAt: string;
};

export type DashboardStatus =
  | { state: "unavailable"; reason: "missing" | "invalid" | "stale" }
  | { state: "ready"; times: JamaatTimes };

const PRAYER_KEYS: DailyPrayerKey[] = ["fajr", "zuhr", "asr", "maghrib", "isha"];
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_AGE_MS = 36 * 60 * 60 * 1000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateJamaatData(raw: unknown, now = Date.now()): DashboardStatus {
  if (raw == null) return { state: "unavailable", reason: "missing" };
  if (!isRecord(raw)) return { state: "unavailable", reason: "invalid" };

  const serviceDate = raw.serviceDate;
  const sourceLabel = raw.sourceLabel;
  const verifiedAt = raw.verifiedAt;
  const fetchedAt = raw.fetchedAt;
  if (typeof serviceDate !== "string" || !isValidDate(serviceDate) ||
      typeof sourceLabel !== "string" || sourceLabel.trim().length < 2 || sourceLabel.length > 120 ||
      typeof verifiedAt !== "string" || typeof fetchedAt !== "string") {
    return { state: "unavailable", reason: "invalid" };
  }

  const verifiedMs = Date.parse(verifiedAt);
  const fetchedMs = Date.parse(fetchedAt);
  if (!Number.isFinite(verifiedMs) || !Number.isFinite(fetchedMs) ||
      verifiedMs > fetchedMs || verifiedMs > now + 5 * 60_000 || fetchedMs > now + 5 * 60_000 ||
      now - fetchedMs > MAX_AGE_MS || now - verifiedMs > 31 * 24 * 60 * 60 * 1000) {
    return { state: "unavailable", reason: "stale" };
  }

  const times = {} as Record<DailyPrayerKey, string>;
  for (const key of PRAYER_KEYS) {
    const value = raw[key];
    if (typeof value !== "string" || !TIME_RE.test(value)) {
      return { state: "unavailable", reason: "invalid" };
    }
    times[key] = value;
  }

  // Most daily tables do not list Friday Jumu'ah separately. An omitted value
  // must remain unknown, NOT be substituted with Zuhr or a hard-coded time.
  const jumuah = raw.jumuah;
  if (jumuah !== null && jumuah !== undefined &&
      (typeof jumuah !== "string" || !TIME_RE.test(jumuah))) {
    return { state: "unavailable", reason: "invalid" };
  }
  return {
    state: "ready",
    times: {
      ...times,
      jumuah: typeof jumuah === "string" ? jumuah : null,
      serviceDate,
      sourceLabel: sourceLabel.trim(),
      verifiedAt,
      fetchedAt,
    },
  };
}

export type WeatherAdvisory = {
  precipitationLikely: boolean;
  freezingRisk: boolean;
  message: string | null;
};

/**
 * Interprets a weather feed's normalized values. It never claims that a
 * courtyard is flooded/icy or gives route-specific advice without observation.
 */
export function evaluateWeather(tempCelsius: unknown, precipitationProbability: unknown): WeatherAdvisory | null {
  if (typeof tempCelsius !== "number" || !Number.isFinite(tempCelsius) || tempCelsius < -80 || tempCelsius > 60 ||
      typeof precipitationProbability !== "number" || !Number.isFinite(precipitationProbability) ||
      precipitationProbability < 0 || precipitationProbability > 100) return null;

  const precipitationLikely = precipitationProbability >= 60;
  const freezingRisk = tempCelsius <= 2;
  const message = precipitationLikely && freezingRisk
    ? "Wet and near-freezing weather is forecast for the wider area. Take care underfoot; local courtyard conditions have not been verified."
    : precipitationLikely
      ? "Rain is likely in the wider area. Consider bringing suitable wet-weather clothing; local conditions have not been verified."
      : freezingRisk
        ? "Near-freezing temperatures are forecast for the wider area. Take care underfoot; local ice has not been verified."
        : null;

  return { precipitationLikely, freezingRisk, message };
}

export function getLondonClockParts(date: Date): { date: string; minutes: number } | null {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) return null;
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return {
      date: `${values.year}-${values.month}-${values.day}`,
      minutes: Number(values.hour) * 60 + Number(values.minute),
    };
  } catch {
    return null;
  }
}

/**
 * Convert a source-provided London wall-clock prayer time into actual instants.
 * Spring's nonexistent hour maps to no instant; autumn's repeated hour maps to
 * two instants, allowing the second occurrence to remain upcoming.
 * Do not use the host computer's time zone for prayer-time arithmetic.
 */
function londonWallClockInstants(serviceDate: string, hhmm: string): number[] {
  const dateParts = serviceDate.split("-").map(Number);
  const hours = Number(hhmm.slice(0, 2));
  const minutes = Number(hhmm.slice(3, 5));
  if (dateParts.length !== 3 || dateParts.some((v) => !Number.isInteger(v)) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hhmm)) return [];
  const naiveUtc = Date.UTC(dateParts[0], dateParts[1] - 1, dateParts[2], hours, minutes);
  const candidates = new Set<number>();
  // London is UTC+0 or UTC+1 in the product's supported modern calendar.
  for (const offsetHours of [0, 1]) {
    const candidate = naiveUtc - offsetHours * 3_600_000;
    const parts = getLondonClockParts(new Date(candidate));
    if (parts?.date === serviceDate && parts.minutes === hours * 60 + minutes) candidates.add(candidate);
  }
  return [...candidates].sort((a, b) => a - b);
}

/** Countdown only runs against a source-validated timetable for today's UK date. */
export function getNextJamaat(
  status: DashboardStatus,
  now = new Date(),
): { prayer: PrayerKey; time: string; minutesUntil: number } | null {
  if (status.state !== "ready") return null;
  const clock = getLondonClockParts(now);
  if (!clock || status.times.serviceDate !== clock.date) return null;
  const [year, month, day] = clock.date.split("-").map(Number);
  const isFriday = new Date(Date.UTC(year, month - 1, day)).getUTCDay() === 5;
  // A weekday Zuhr line in a generic five-prayer table cannot establish
  // that a Friday Zuhr congregation takes place. The Friday countdown may
  // show separately sourced Jumu'ah, but must not present Zuhr as its proxy.
  const ordered: PrayerKey[] = isFriday
    ? ["fajr", "jumuah", "asr", "maghrib", "isha"]
    : ["fajr", "zuhr", "asr", "maghrib", "isha"];
  const current = now.getTime();
  const upcoming = ordered.flatMap((prayer) =>
    status.times[prayer] === null ? [] : londonWallClockInstants(clock.date, status.times[prayer] as string)
      .filter((instant) => instant >= current)
      .map((instant) => ({ prayer, time: status.times[prayer] as string, instant })),
  ).sort((a, b) => a.instant - b.instant)[0];
  return upcoming
    ? { prayer: upcoming.prayer, time: upcoming.time, minutesUntil: Math.ceil((upcoming.instant - current) / 60_000) }
    : null;
}
