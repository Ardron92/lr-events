/**
 * Live smoke test for the data layer:
 *   npm run verify
 *
 * It uses the same pure functions as the app, but fetches the public VATSIM
 * APIs directly so we can confirm the Romanian filter and booking matching.
 */
import { buildFeedEvents } from "../src/lib/events";
import { isRelevantEvent } from "../src/lib/airports";
import { countdown, dateParts, zuluRange } from "../src/lib/dates";
import type { Booking, VatsimEvent } from "../src/types";

const EVENTS_URL = "https://my.vatsim.net/api/v2/events/latest";
const BOOKINGS_URL = "https://atc-bookings.vatsim.net/api/booking?callsign=LR%2CLUKK%2CLUUU";

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  return (await response.json()) as T;
}

async function main() {
  const [eventsPayload, bookings] = await Promise.all([
    getJson<{ data: VatsimEvent[] }>(EVENTS_URL),
    getJson<Booking[]>(BOOKINGS_URL),
  ]);

  const all = eventsPayload.data;
  const relevant = all.filter(isRelevantEvent);
  const feed = buildFeedEvents(all, bookings, Date.now());

  console.log(`\nmyVATSIM events: ${all.length}`);
  console.log(`Relevant (LR / LUKK): ${relevant.length}`);
  console.log(`Upcoming after filtering: ${feed.length}`);
  console.log(`Tracked bookings returned: ${bookings.length}\n`);

  for (const event of feed) {
    const parts = dateParts(event.startsAt);
    const cd = countdown(event.startsAt, event.endsAt);
    console.log(`• ${event.name}  [${event.region}]`);
    console.log(`  ${parts.long} · ${zuluRange(event.startsAt, event.endsAt)} · ${cd.label}`);
    console.log(`  airports: ${event.airportsInfo.map((a) => a.icao).join(", ")}`);
    console.log(`  bookings: ${event.bookings.length}`);
    for (const booking of event.bookings) {
      console.log(`    - ${booking.callsign}  ${booking.start} → ${booking.end}  CID ${booking.cid}`);
    }
    console.log("");
  }

  const failure =
    !Array.isArray(all) ||
    relevant.length === 0 ||
    feed.length === 0 ||
    !feed.every((event) => event.airportsInfo.some((a) => a.icao.startsWith("LR") || a.icao === "LUKK"));

  if (failure) {
    console.error("Smoke test failed: no relevant Romanian events were produced.");
    process.exitCode = 1;
    return;
  }

  console.log("OK — Romanian/Chișinău events and bookings were parsed successfully.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
