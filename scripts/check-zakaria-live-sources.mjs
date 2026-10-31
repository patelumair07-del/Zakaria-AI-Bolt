import { fetchLiveZakariaContext } from "../supabase/functions/_shared/official-live-data.ts";

const now = new Date();
const date = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", dateStyle: "full",
}).format(now);
let failed = false;

console.log(`Zakaria official-source integration check — ${date}`);
const prayer = await fetchLiveZakariaContext("What are Zakaria Masjid prayer times today?", now);
if (prayer.includes("LIVE OFFICIAL ZAKARIA PRAYER TIMETABLE")) {
  console.log("PASS prayer timetable: official page returned a complete, date-matched timetable.");
  console.log(prayer);
} else {
  failed = true;
  console.error("FAIL prayer timetable: live data could not be verified. No times should be displayed as confirmed.");
  console.error(prayer);
}

const events = await fetchLiveZakariaContext("What events are coming up at Zakaria Masjid?", now);
if (events.includes("LIVE OFFICIAL ZAKARIA MASJID EVENTS")) {
  console.log("PASS events: structured, date-bearing official event entries were validated.");
  console.log(events);
} else if (events.includes("official events page was retrieved")) {
  console.log("SAFE FALLBACK events: the official page was reachable, but no structured event feed was validated.");
  console.log(events);
} else {
  failed = true;
  console.error("FAIL events source check: the official events page could not be checked.");
  console.error(events);
}

if (failed) process.exitCode = 1;
