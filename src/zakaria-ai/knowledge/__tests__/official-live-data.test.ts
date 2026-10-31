import { afterEach, describe, expect, it, vi } from "vitest";
import { asksForNonTodayPrayerDate, fetchLiveZakariaContext, getLondonDateISO, parseOfficialEventsHtml, parsePrayerTimetableHtml } from "../../../../supabase/functions/_shared/official-live-data";

const validPage = `
  <h1>22 October 2026 10 Jumādā al-Ula 1448 Zuhr Jamaat</h1>
  <table><tr><th>Prayer</th><th>Begins</th><th>Jamaat</th></tr>
  <tr><td>Fajr</td><td>5:49 am</td><td>7:00 am</td></tr>
  <tr><td>Sunrise</td><td>7:47 am</td><td></td></tr>
  <tr><td>Zuhr</td><td>12:55 pm</td><td>1:30 pm</td></tr>
  <tr><td>Asr</td><td>4:01 pm</td><td>5:00 pm</td></tr>
  <tr><td>Maghrib</td><td>5:59 pm</td><td>5:59 pm</td></tr>
  <tr><td>Isha</td><td>7:31 pm</td><td>8:00 pm</td></tr></table>`;

describe("live official timetable parser", () => {
  it("extracts only a complete timetable for the expected date", () => {
    const result = parsePrayerTimetableHtml(validPage, "2026-10-22");
    expect(result?.rows).toHaveLength(6);
    expect(result?.rows.find((row) => row.name === "Zuhr")).toEqual({ name: "Zuhr", begins: "12:55 pm", jamaat: "1:30 pm" });
    expect(result?.sourceUrl).toBe("https://www.zakariamasjid.org.uk/");
  });

  it("rejects a stale date", () => {
    expect(parsePrayerTimetableHtml(validPage, "2026-10-23")).toBeNull();
  });

  it("rejects an incomplete table instead of filling missing prayers", () => {
    expect(parsePrayerTimetableHtml(validPage.replace(/<tr><td>Isha[\s\S]*?<\/tr>/, ""), "2026-10-22")).toBeNull();
  });

  it("rejects non-time text in a prayer row", () => {
    const malformed = validPage.replace("5:49 am", "call us for times");
    expect(parsePrayerTimetableHtml(malformed, "2026-10-22")).toBeNull();
  });

  it("requires explicit Prayer / Begins / Jamaat headers", () => {
    const noHeaders = validPage.replace("<th>Prayer</th><th>Begins</th><th>Jamaat</th>", "<th>Times</th><th>Today</th><th>Schedule</th>");
    expect(parsePrayerTimetableHtml(noHeaders, "2026-10-22")).toBeNull();
  });

  it("uses Europe/London calendar date around timezone boundaries", () => {
    expect(getLondonDateISO(new Date("2026-10-22T23:30:00.000Z"))).toBe("2026-10-23");
  });

  it("does not answer a future-date request with today's timetable", () => {
    const now = new Date("2026-10-22T12:00:00.000Z");
    expect(asksForNonTodayPrayerDate("What are the prayer times tomorrow?", now)).toBe(true);
    expect(asksForNonTodayPrayerDate("What are Friday prayer times?", now)).toBe(true);
    expect(asksForNonTodayPrayerDate("What are today's prayer times?", now)).toBe(false);
    expect(asksForNonTodayPrayerDate("Prayer times on 22 October 2026", now)).toBe(false);
    expect(asksForNonTodayPrayerDate("Prayer times on 22/10/2026", now)).toBe(false);
  });

  it("recognises a weekday matching today as today's request", () => {
    const friday = new Date("2026-10-23T12:00:00.000Z");
    expect(asksForNonTodayPrayerDate("What are Friday prayer times?", friday)).toBe(false);
  });
});


afterEach(() => {
  vi.unstubAllGlobals();
});

describe("official live source fetch boundary", () => {
  it("does not follow an off-domain redirect", async () => {
    const mockedFetch = vi.fn(async (_url: string, _options?: RequestInit) => new Response(null, {
      status: 302,
      headers: { Location: "https://example.com/redirected-content" },
    }));
    vi.stubGlobal("fetch", mockedFetch);
    const result = await fetchLiveZakariaContext("What are the prayer times today?", new Date("2026-10-22T12:00:00.000Z"));
    expect(mockedFetch).toHaveBeenCalledTimes(2); // modern and legacy approved official homepages
    expect(mockedFetch.mock.calls.map(([url]) => url)).toEqual([
      "https://www.zakaria.org.uk/", "https://www.zakariamasjid.org.uk/",
    ]);
    for (const [, options] of mockedFetch.mock.calls) {
      expect(options).toMatchObject({ redirect: "manual", credentials: "omit" });
    }
    expect(mockedFetch.mock.calls.some(([url]) => String(url).includes("example.com"))).toBe(false);
    expect(result).toContain("Current prayer times are not verified");
  });

  it("rejects oversized HTML even when Content-Length is missing", async () => {
    const mockedFetch = vi.fn(async () => new Response(new Uint8Array(500_001), {
      headers: { "Content-Type": "text/html" },
    }));
    vi.stubGlobal("fetch", mockedFetch);
    const result = await fetchLiveZakariaContext("What are the prayer times today?", new Date("2026-10-22T12:00:00.000Z"));
    expect(result).toContain("Current prayer times are not verified");
  });
});


describe("official events parser", () => {
  const now = new Date("2026-10-22T12:00:00.000Z");

  it("accepts only official-page event cards with valid machine-readable dates", () => {
    const html = `
      <article class="event-item"><h3><a href="/event/community-evening">Community Evening</a></h3><time datetime="2026-10-25T18:00:00">25 October 2026</time></article>
      <article class="event-item"><h3>Past Lecture</h3><time datetime="2026-10-01">1 October 2026</time></article>
      <article class="event-item"><h3>Undated Announcement</h3><p>Coming soon</p></article>
      <article class="event-item"><h3>Invalid Date</h3><time datetime="2026-19-42">unknown</time></article>`;
    expect(parseOfficialEventsHtml(html, now)).toEqual([{
      title: "Community Evening",
      date: "2026-10-25",
      sourceUrl: "https://www.zakariamasjid.org.uk/our-events",
    }]);
  });

  it("accepts JSON-LD Event entries only when Zakaria is the organiser or event URL is official", () => {
    const html = `<script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org", "@type": "Event", name: "Open Day",
      startDate: "2026-10-27T11:00:00+01:00", organizer: { "@type": "Organization", name: "Zakaria Masjid" },
    })}</script><script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org", "@type": "Event", name: "Unverified external event",
      startDate: "2026-10-28", url: "https://example.com/event",
    })}</script>`;
    expect(parseOfficialEventsHtml(html, now)).toEqual([{
      title: "Open Day", date: "2026-10-27", sourceUrl: "https://www.zakariamasjid.org.uk/our-events",
    }]);
  });

  it("does not treat the current official shortcode placeholder as an event", () => {
    const observedOfficialPage = `<h1>Our Events</h1><p>[trx_sc_events type="default" title="upcoming events" count="8"]</p>`;
    expect(parseOfficialEventsHtml(observedOfficialPage, now)).toEqual([]);
  });

  it("rejects oversized event pages", () => {
    expect(parseOfficialEventsHtml("x".repeat(500_001), now)).toEqual([]);
  });

  it("bounds deeply nested JSON-LD instead of recursing without limit", () => {
    let nested: unknown = { "@type": "Event", name: "Too deeply nested", startDate: "2026-10-27", organizer: { name: "Zakaria Masjid" } };
    for (let index = 0; index < 100; index++) nested = { "@graph": nested };
    const html = `<script type="application/ld+json">${JSON.stringify(nested)}</script>`;
    expect(() => parseOfficialEventsHtml(html, now)).not.toThrow();
    expect(parseOfficialEventsHtml(html, now)).toEqual([]);
  });

  it("passes only structured upcoming events into the live AI context", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      `<article class="event-item"><div class="inner"><h3>Community Evening</h3><time datetime="2026-10-25">25 October 2026</time></div></article>`,
      { status: 200, headers: { "Content-Type": "text/html" } },
    )));
    const context = await fetchLiveZakariaContext("What events are coming up?", now);
    expect(context).toContain("LIVE OFFICIAL ZAKARIA MASJID EVENTS");
    expect(context).toContain("Community Evening");
    expect(context).toContain("2026-10-25");
    expect(context).toContain("Do not infer venue, speaker, time");
  });

  it("fails safely when the official page exposes only an event shortcode", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      `<h1>Our Events</h1><p>[trx_sc_events type="default" title="upcoming events"]</p>`,
      { status: 200, headers: { "Content-Type": "text/html" } },
    )));
    const context = await fetchLiveZakariaContext("Any upcoming events?", now);
    expect(context).toContain("rendered as a placeholder");
    expect(context).toContain("This does not mean there are no events");
  });
});
