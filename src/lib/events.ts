import type { Booking, FeedEvent, Region, VatsimEvent } from "../types";
import {
  eventRegion,
  getAirport,
  isRelevantEvent,
  isTrackedCallsign,
  matchesEventPosition,
} from "./airports";
import { overlaps, parseVatsimDate } from "./dates";

const SETUP_MINUTES = 30;

export type BookingRole = "DEL" | "GND" | "TWR" | "APP" | "DEP" | "CTR" | "FSS" | "OTHER";

export function bookingRole(callsign: string): BookingRole {
  const match = callsign.trim().toUpperCase().match(/_([A-Z]{3})$/);
  const suffix = match?.[1];
  if (
    suffix === "DEL" ||
    suffix === "GND" ||
    suffix === "TWR" ||
    suffix === "APP" ||
    suffix === "DEP" ||
    suffix === "CTR" ||
    suffix === "FSS"
  ) {
    return suffix;
  }
  if (callsign.toUpperCase().endsWith("_CTR")) return "CTR";
  return "OTHER";
}

export const ROLE_LABEL: Record<BookingRole, string> = {
  DEL: "Delivery",
  GND: "Ground",
  TWR: "Tower",
  APP: "Approach",
  DEP: "Departure",
  CTR: "Control",
  FSS: "Flight Service",
  OTHER: "Position",
};

export function ratingLabel(rating: number | null | undefined) {
  switch (rating) {
    case 1:
      return "OBS";
    case 2:
      return "S1";
    case 3:
      return "S2";
    case 4:
      return "S3";
    case 5:
      return "C1";
    case 6:
      return "C2";
    case 7:
      return "C3";
    case 8:
      return "I1";
    case 9:
      return "I3";
    case 10:
      return "SUP";
    case 11:
      return "ADM";
    default:
      return null;
  }
}

export function bookingsForEvent(
  event: Pick<VatsimEvent, "airports" | "start_time" | "end_time">,
  bookings: Booking[],
) {
  const icaos = event.airports.map((a) => a.icao);
  const start = parseVatsimDate(event.start_time).getTime() - SETUP_MINUTES * 60_000;
  const end = parseVatsimDate(event.end_time).getTime() + SETUP_MINUTES * 60_000;
  return bookings
    .filter((booking) => {
      if (!isTrackedCallsign(booking.callsign)) return false;
      if (!matchesEventPosition(booking.callsign, icaos)) return false;
      return overlaps(
        parseVatsimDate(booking.start).getTime(),
        parseVatsimDate(booking.end).getTime(),
        start,
        end,
      );
    })
    .sort((a, b) => parseVatsimDate(a.start).getTime() - parseVatsimDate(b.start).getTime());
}

export function buildFeedEvents(
  rawEvents: VatsimEvent[],
  bookings: Booking[],
  now = Date.now(),
): FeedEvent[] {
  const seen = new Set<number>();
  const feed: FeedEvent[] = [];

  for (const raw of rawEvents) {
    if (!raw || typeof raw.id !== "number" || seen.has(raw.id)) continue;
    if (!isRelevantEvent(raw)) continue;

    const startsAt = parseVatsimDate(raw.start_time);
    const endsAt = parseVatsimDate(raw.end_time);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) continue;
    if (endsAt.getTime() <= now) continue;

    const icaos = [...new Set((raw.airports ?? []).map((a) => a.icao.toUpperCase()))];
    const airportsInfo = icaos.map(getAirport);
    const region: Region = eventRegion(icaos);

    seen.add(raw.id);
    feed.push({
      ...raw,
      startsAt,
      endsAt,
      airportsInfo,
      region,
      bookings: bookingsForEvent(raw, bookings),
    });
  }

  return feed.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

export function filterByRegion(events: FeedEvent[], region: "ALL" | "RO" | "MD") {
  if (region === "ALL") return events;
  if (region === "RO") return events.filter((e) => e.region === "RO" || e.region === "MIX");
  return events.filter((e) => e.region === "MD" || e.region === "MIX");
}

export function regionLabel(region: Region) {
  if (region === "RO") return "ROMANIA";
  if (region === "MD") return "CHIȘINĂU";
  return "ROMANIA · CHIȘINĂU";
}
