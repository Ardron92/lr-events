import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import type { Booking, FeedEvent, LiveController, MemberInfo } from "../types";
import {
  errorMessage,
  fetchBookings,
  fetchEvents,
  fetchLiveControllers,
  fetchMemberInfo,
  loadCache,
  saveCache,
  type CachedFeed,
} from "../lib/api";
import { buildFeedEvents } from "../lib/events";

export type MemberMap = Record<string, MemberInfo>;

type RefreshMode = "initial" | "manual" | "silent";

export function useFeed() {
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [live, setLive] = useState<LiveController[]>([]);
  const [members, setMembers] = useState<MemberMap>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [bookingsError, setBookingsError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const membersRef = useRef<MemberMap>({});
  const cacheRef = useRef<CachedFeed | null>(null);
  const lastUpdatedRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const inFlightRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const applyCache = useCallback((cache: CachedFeed) => {
    cacheRef.current = cache;
    membersRef.current = cache.members ?? {};
    setMembers(cache.members ?? {});
    setEvents(buildFeedEvents(cache.events, cache.bookings, Date.now()));
    setLastUpdated(cache.savedAt);
    lastUpdatedRef.current = cache.savedAt;
  }, []);

  const refresh = useCallback(async (mode: RefreshMode = "manual") => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    if (mode === "manual") setRefreshing(true);
    if (mode === "initial" && !cacheRef.current) setLoading(true);
    setError(null);

    try {
      const rawEvents = await fetchEvents();

      const [bookingsResult, liveResult] = await Promise.allSettled([
        fetchBookings(),
        fetchLiveControllers(),
      ]);

      let bookings: Booking[];
      if (bookingsResult.status === "fulfilled") {
        bookings = bookingsResult.value;
        setBookingsError(false);
      } else {
        bookings = cacheRef.current?.bookings ?? [];
        setBookingsError(true);
      }

      const liveControllers = liveResult.status === "fulfilled" ? liveResult.value : [];

      const cids = [...new Set(bookings.map((b) => b.cid))].slice(0, 16);
      const missing = cids.filter((cid) => !membersRef.current[String(cid)]);
      if (missing.length > 0) {
        const results = await Promise.allSettled(missing.map((cid) => fetchMemberInfo(cid)));
        const next: MemberMap = { ...membersRef.current };
        results.forEach((result, index) => {
          const cid = missing[index];
          if (result.status === "fulfilled" && cid !== undefined) {
            next[String(cid)] = result.value;
          }
        });
        membersRef.current = next;
        if (mountedRef.current) setMembers(next);
      }

      const feed = buildFeedEvents(rawEvents, bookings, Date.now());
      const savedAt = Date.now();
      const nextCache: CachedFeed = {
        version: 2,
        savedAt,
        events: rawEvents,
        bookings,
        members: membersRef.current,
      };
      cacheRef.current = nextCache;

      if (!mountedRef.current) return;

      setEvents(feed);
      setLive(liveControllers);
      setOffline(false);
      setLastUpdated(savedAt);
      lastUpdatedRef.current = savedAt;

      await saveCache(nextCache);
    } catch (err) {
      if (!mountedRef.current) return;
      setError(errorMessage(err));
      if (cacheRef.current) setOffline(true);
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cache = await loadCache();
      if (cancelled) return;
      if (cache) applyCache(cache);
      await refresh("initial");
    })();
    return () => {
      cancelled = true;
    };
  }, [applyCache, refresh]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (
        state === "active" &&
        lastUpdatedRef.current &&
        Date.now() - lastUpdatedRef.current > 10 * 60_000
      ) {
        void refresh("silent");
      }
    });
    return () => subscription.remove();
  }, [refresh]);

  return {
    events,
    live,
    members,
    loading,
    refreshing,
    error,
    offline,
    bookingsError,
    lastUpdated,
    refresh,
  };
}
