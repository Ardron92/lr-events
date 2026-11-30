import AsyncStorage from "@react-native-async-storage/async-storage";

import type {
  Booking,
  LiveController,
  MemberInfo,
  VatsimDataFeed,
  VatsimEvent,
} from "../types";
import { isTrackedCallsign } from "./airports";

const EVENTS_URL = "https://my.vatsim.net/api/v2/events/latest";
const LIVE_URL = "https://data.vatsim.net/v3/vatsim-data.json";

// Native apps call VATSIM directly. For the optional browser preview, point
// these at the local proxy in scripts/dev-proxy.mjs (see README).
const BOOKINGS_BASE = (
  process.env.EXPO_PUBLIC_BOOKINGS_BASE ?? "https://atc-bookings.vatsim.net/api"
).replace(/\/$/, "");
const MEMBERS_BASE = (
  process.env.EXPO_PUBLIC_MEMBERS_BASE ?? "https://api.vatsim.net/v2"
).replace(/\/$/, "");

const CACHE_KEY = "lr-events/cache/v2";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function getJson<T>(url: string, timeoutMs = 15_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new ApiError(response.status, `VATSIM returned HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchEvents(): Promise<VatsimEvent[]> {
  const payload = await getJson<{ data?: VatsimEvent[] }>(EVENTS_URL);
  if (!Array.isArray(payload.data)) {
    throw new ApiError(502, "Unexpected events response");
  }
  return payload.data;
}

/**
 * One request returns every booking whose callsign contains "LR", "LUKK" or
 * "LUUU". The central API does substring matching, so we filter out false
 * positives like EDWW_ALR_CTR afterwards.
 */
export async function fetchBookings(): Promise<Booking[]> {
  const data = await getJson<Booking[]>(
    `${BOOKINGS_BASE}/booking?callsign=${encodeURIComponent("LR,LUKK,LUUU")}`,
  );
  if (!Array.isArray(data)) throw new ApiError(502, "Unexpected bookings response");
  return data.filter((booking) => isTrackedCallsign(booking.callsign));
}

export async function fetchLiveControllers(): Promise<LiveController[]> {
  const feed = await getJson<VatsimDataFeed>(LIVE_URL, 12_000);
  return (feed.controllers ?? [])
    .filter((c) => isTrackedCallsign(c.callsign) && !c.callsign.toUpperCase().endsWith("_OBS"))
    .sort((a, b) => a.callsign.localeCompare(b.callsign));
}

const memberCache = new Map<number, MemberInfo>();

export async function fetchMemberInfo(cid: number): Promise<MemberInfo> {
  const cached = memberCache.get(cid);
  if (cached) return cached;
  const data = await getJson<{ rating?: number; subdivision_id?: string | null }>(
    `${MEMBERS_BASE}/members/${cid}`,
    8_000,
  );
  const info: MemberInfo = {
    rating: typeof data.rating === "number" ? data.rating : 0,
    subdivision: data.subdivision_id ?? null,
  };
  memberCache.set(cid, info);
  return info;
}

export type CachedFeed = {
  version: 2;
  savedAt: number;
  events: VatsimEvent[];
  bookings: Booking[];
  members: Record<string, MemberInfo>;
};

export async function loadCache(): Promise<CachedFeed | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedFeed;
    if (parsed?.version !== 2 || !Array.isArray(parsed.events) || !Array.isArray(parsed.bookings)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function saveCache(feed: CachedFeed) {
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(feed));
  } catch {
    // Cache is a nicety, never a reason to break the feed.
  }
}

export function errorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 429) {
    return "VATSIM is rate-limiting requests. Try again in a minute.";
  }
  if (error instanceof Error && /abort/i.test(error.message)) {
    return "The request timed out. Check your connection and retry.";
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong while talking to VATSIM.";
}
