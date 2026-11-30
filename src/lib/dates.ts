const BUCHAREST = "Europe/Bucharest";

/**
 * myVATSIM returns ISO dates with 6 fractional digits (which older JS engines
 * reject), while the booking API returns `YYYY-MM-DD HH:mm:ss` in UTC.
 */
export function parseVatsimDate(value: string | null | undefined): Date {
  if (!value) return new Date(Number.NaN);
  let s = value.trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) {
    s = `${s.replace(" ", "T")}Z`;
  }
  // Trim 6-digit (or longer) fractional seconds down to milliseconds.
  s = s.replace(/(\.\d{3})\d+/, "$1");
  // A timestamp without a zone is UTC in every VATSIM API we use.
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(s)) s += "Z";
  return new Date(s);
}

function format(date: Date, options: Intl.DateTimeFormatOptions, timeZone = BUCHAREST) {
  try {
    return new Intl.DateTimeFormat("en-GB", { ...options, timeZone }).formatToParts(date);
  } catch {
    return new Intl.DateTimeFormat("en-GB", options).formatToParts(date);
  }
}

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) {
  return parts.find((p) => p.type === type)?.value ?? "";
}

export function zuluTime(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).format(date);
}

export function localTime(date: Date) {
  const p = format(date, { hour: "2-digit", minute: "2-digit", hour12: false });
  return `${part(p, "hour")}:${part(p, "minute")}`;
}

export function zuluRange(start: Date, end: Date) {
  const suffix = start.toISOString().slice(0, 10) !== end.toISOString().slice(0, 10) ? " (+1)" : "";
  return `${zuluTime(start)}–${zuluTime(end)}z${suffix}`;
}

export function localRange(start: Date, end: Date) {
  const suffix = localDayKey(start) !== localDayKey(end) ? " (+1)" : "";
  return `${localTime(start)}–${localTime(end)}${suffix}`;
}

export function localDayKey(date: Date) {
  return format(date, { year: "numeric", month: "2-digit", day: "2-digit" })
    .map((p) => (p.type === "literal" ? "" : p.value))
    .join("");
}

export function dateParts(date: Date) {
  const p = format(date, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const short = format(date, { weekday: "short", month: "short", day: "2-digit" });
  return {
    weekdayLong: part(p, "weekday"),
    weekday: part(short, "weekday").toUpperCase(),
    day: part(short, "day"),
    month: part(short, "month").toUpperCase(),
    monthLong: part(p, "month"),
    year: part(p, "year"),
    long: `${part(p, "weekday")}, ${part(p, "day")} ${part(p, "month")} ${part(p, "year")}`,
    short: `${part(short, "weekday")} ${part(short, "day")} ${part(short, "month")}`,
  };
}

export function monthHeading(date: Date) {
  const p = format(date, { month: "long", year: "numeric" });
  return `${part(p, "month")} ${part(p, "year")}`.toUpperCase();
}

export function durationLabel(start: Date, end: Date) {
  const minutes = Math.max(0, Math.round((end.getTime() - start.getTime()) / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export type EventPhase = "upcoming" | "live" | "ended";

export function eventPhase(start: Date, end: Date, now = Date.now()): EventPhase {
  if (now >= end.getTime()) return "ended";
  if (now >= start.getTime()) return "live";
  return "upcoming";
}

export function countdown(start: Date, end: Date, now = Date.now()) {
  const phase = eventPhase(start, end, now);
  if (phase === "live") {
    return { phase, label: "LIVE NOW", compact: "LIVE", minutes: 0 };
  }
  if (phase === "ended") {
    return { phase, label: "Ended", compact: "ENDED", minutes: 0 };
  }
  const diff = Math.max(0, start.getTime() - now);
  const totalMinutes = Math.floor(diff / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const pad = (n: number) => String(n).padStart(2, "0");
  let label: string;
  let compact: string;
  if (days > 0) {
    label = `in ${days}d ${hours}h`;
    compact = `T−${days}D ${pad(hours)}H`;
  } else if (hours > 0) {
    label = `in ${hours}h ${minutes}m`;
    compact = `T−${hours}H ${pad(minutes)}M`;
  } else {
    label = `in ${minutes}m`;
    compact = `T−${minutes}M`;
  }
  return { phase, label, compact, minutes: totalMinutes };
}

export function timeAgo(timestamp: number | null, now = Date.now()) {
  if (!timestamp) return "not updated yet";
  const seconds = Math.max(0, Math.round((now - timestamp) / 1000));
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export function overlaps(startA: number, endA: number, startB: number, endB: number) {
  return startA < endB && endA > startB;
}
