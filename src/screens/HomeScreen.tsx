import { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";

import { colors, fonts, gradients } from "../theme";
import type { FeedEvent, LiveController } from "../types";
import { filterByRegion } from "../lib/events";
import { monthHeading, timeAgo } from "../lib/dates";
import { openUrl } from "../lib/links";
import { tap } from "../lib/haptics";
import { useNow } from "../hooks/useNow";
import { RadarBackdrop, RadarMark } from "../components/RadarBackdrop";
import { PulseDot, TricolorBar } from "../components/Tag";
import { HeroEvent } from "../components/HeroEvent";
import { EventCard } from "../components/EventCard";
import { LiveStrip } from "../components/LiveStrip";
import { HomeSkeleton } from "../components/Skeleton";

type Filter = "ALL" | "RO" | "MD";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "ALL EVENTS" },
  { key: "RO", label: "🇷🇴 ROMANIA" },
  { key: "MD", label: "🇲🇩 CHIȘINĂU" },
];

type ListRow =
  | { type: "month"; key: string; label: string }
  | { type: "event"; key: string; event: FeedEvent; index: number };

export function HomeScreen({
  events,
  live,
  loading,
  refreshing,
  error,
  lastUpdated,
  onRefresh,
  onSelect,
  onInfo,
}: {
  events: FeedEvent[];
  live: LiveController[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  lastUpdated: number | null;
  onRefresh: () => void;
  onSelect: (id: number) => void;
  onInfo: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const now = useNow(30_000);

  const activeEvents = useMemo(
    () => events.filter((event) => event.endsAt.getTime() > now),
    [events, now],
  );
  const filtered = useMemo(() => filterByRegion(activeEvents, filter), [activeEvents, filter]);
  const hero = filtered[0];
  const rest = filtered.slice(1);

  const rows = useMemo<ListRow[]>(() => {
    const output: ListRow[] = [];
    let lastMonth = "";
    rest.forEach((event, index) => {
      const month = monthHeading(event.startsAt);
      if (month !== lastMonth) {
        output.push({ type: "month", key: `month-${month}`, label: month });
        lastMonth = month;
      }
      output.push({ type: "event", key: `event-${event.id}`, event, index });
    });
    return output;
  }, [rest]);

  const showSkeleton = loading && events.length === 0;
  const showEmpty = !showSkeleton && filtered.length === 0;

  return (
    <View style={styles.screen}>
      <LinearGradient colors={gradients.screen} style={StyleSheet.absoluteFill} />
      <RadarBackdrop style={styles.bgRadar} opacity={0.32} />

      <SafeAreaView edges={["top"]} style={styles.safe}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.mark}>
              <RadarMark size={26} />
            </View>
            <View>
              <Text style={styles.brandTitle}>LR EVENTS</Text>
              <View style={styles.brandSubRow}>
                <TricolorBar width={22} />
                <Text style={styles.brandSub}>ROMANIA ON VATSIM</Text>
              </View>
            </View>
          </View>

          <View style={styles.headerRight}>
            {live.length > 0 ? (
              <View style={styles.livePill}>
                <PulseDot size={5} />
                <Text style={styles.livePillText}>{live.length} LIVE</Text>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="About this app"
              hitSlop={10}
              onPress={() => {
                tap();
                onInfo();
              }}
              style={styles.infoButton}
            >
              <Ionicons name="information-circle-outline" size={22} color={colors.textDim} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.green}
              colors={[colors.green]}
              progressBackgroundColor={colors.surfaceRaised}
            />
          }
        >
          {error && events.length > 0 ? (
            <View style={styles.offlineBanner}>
              <Ionicons name="cloud-offline-outline" size={15} color={colors.amber} />
              <Text style={styles.offlineText} numberOfLines={2}>
                {error} Showing saved data.
              </Text>
              <Pressable onPress={onRefresh} hitSlop={8}>
                <Text style={styles.retryText}>RETRY</Text>
              </Pressable>
            </View>
          ) : null}

          {showSkeleton ? <HomeSkeleton /> : null}

          {!showSkeleton && error && events.length === 0 ? (
            <ErrorState message={error} onRetry={onRefresh} />
          ) : null}

          {!showSkeleton && !error && filtered.length > 0 && hero ? (
            <View style={styles.heroWrap}>
              <HeroEvent event={hero} now={now} onPress={() => onSelect(hero.id)} />
            </View>
          ) : null}

          {!showSkeleton ? (
            <View style={styles.liveWrap}>
              <LiveStrip controllers={live} />
            </View>
          ) : null}

          {showEmpty && !error ? (
            <EmptyState
              filter={filter}
              onReset={() => setFilter("ALL")}
              onRefresh={onRefresh}
            />
          ) : null}

          {!showSkeleton && filtered.length > 0 ? (
            <>
              <View style={styles.sectionRow}>
                <View>
                  <Text style={styles.overline}>ON THE RADAR</Text>
                  <Text style={styles.sectionSub}>
                    {filtered.length} tracked {filtered.length === 1 ? "event" : "events"} on myVATSIM
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Refresh events"
                  hitSlop={8}
                  onPress={() => {
                    tap();
                    onRefresh();
                  }}
                  style={styles.refreshButton}
                >
                  <Ionicons name="refresh" size={15} color={colors.textDim} />
                </Pressable>
              </View>

              <View style={styles.chipRow}>
                {FILTERS.map((item) => {
                  const active = filter === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        tap();
                        setFilter(item.key);
                      }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.list}>
                {rows.map((row) =>
                  row.type === "month" ? (
                    <View key={row.key} style={styles.monthRow}>
                      <Text style={styles.monthText}>{row.label}</Text>
                      <View style={styles.monthLine} />
                    </View>
                  ) : (
                    <EventCard
                      key={row.key}
                      event={row.event}
                      index={row.index}
                      now={now}
                      onPress={() => onSelect(row.event.id)}
                    />
                  ),
                )}
              </View>

              {rest.length === 0 ? (
                <View style={styles.noteCard}>
                  <Ionicons name="airplane-outline" size={18} color={colors.green} />
                  <View style={styles.noteText}>
                    <Text style={styles.noteTitle}>That's the only one for now</Text>
                    <Text style={styles.noteBody}>
                      New Romanian and Chișinău events appear here as soon as they are
                      published on myVATSIM.
                    </Text>
                  </View>
                </View>
              ) : null}
            </>
          ) : null}

          <View style={styles.footer}>
            <Pressable onPress={() => void openUrl("https://my.vatsim.net/events")}>
              <Text style={styles.footerLink}>myVATSIM EVENTS</Text>
            </Pressable>
            <Text style={styles.footerDot}>·</Text>
            <Pressable onPress={() => void openUrl("https://atc-bookings.vatsim.net")}>
              <Text style={styles.footerLink}>VATSIM ATC BOOKINGS</Text>
            </Pressable>
            <Text style={styles.footerUpdated}>
              {lastUpdated ? `Updated ${timeAgo(lastUpdated, now)}` : "Waiting for the first update"}
            </Text>
            <Text style={styles.footerNote}>
              Romania = LR airports · Chișinău = LUKK. Bookings are read from VATSIM's
              central booking system, so local vACC booking tools may not be included.
            </Text>
            <Text style={styles.footerNote}>Not affiliated with VATSIM or ROMATSA.</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.errorCard}>
      <View style={styles.errorIcon}>
        <Ionicons name="cloud-offline-outline" size={24} color={colors.amber} />
      </View>
      <Text style={styles.errorTitle}>VATSIM is out of reach</Text>
      <Text style={styles.errorBody}>{message}</Text>
      <Pressable onPress={onRetry} style={styles.primaryButton}>
        <Text style={styles.primaryButtonText}>TRY AGAIN</Text>
      </Pressable>
    </View>
  );
}

function EmptyState({
  filter,
  onReset,
  onRefresh,
}: {
  filter: Filter;
  onReset: () => void;
  onRefresh: () => void;
}) {
  const filtered = filter !== "ALL";
  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyRadar}>
        <RadarBackdrop style={styles.emptyRadarInner} opacity={0.7} />
      </View>
      <Text style={styles.overline}>RADAR CLEAR</Text>
      <Text style={styles.emptyTitle}>
        {filtered ? "No events for this filter" : "No Romanian events scheduled"}
      </Text>
      <Text style={styles.emptyBody}>
        {filtered
          ? "Try the full radar view — there may be events in the other FIR."
          : "We watch myVATSIM's event feed and surface anything touching an LR airport or Chișinău. New events will appear here automatically."}
      </Text>
      <Pressable onPress={filtered ? onReset : onRefresh} style={styles.primaryButton}>
        <Text style={styles.primaryButtonText}>
          {filtered ? "SHOW ALL EVENTS" : "CHECK AGAIN"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  bgRadar: {
    top: -330,
    left: "50%",
    marginLeft: -310,
  },
  safe: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  mark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(67,245,165,0.08)",
    borderWidth: 1,
    borderColor: "rgba(67,245,165,0.22)",
  },
  brandTitle: {
    fontFamily: fonts.display,
    fontSize: 16,
    letterSpacing: 1.6,
    color: colors.text,
  },
  brandSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  brandSub: {
    fontFamily: fonts.mono,
    fontSize: 7.5,
    letterSpacing: 1.5,
    color: colors.textMuted,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.greenSoft,
    borderWidth: 1,
    borderColor: colors.greenLine,
  },
  livePillText: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 0.7,
    color: colors.green,
  },
  infoButton: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingTop: 4,
    paddingBottom: 40,
  },
  heroWrap: {
    paddingHorizontal: 20,
  },
  liveWrap: {
    paddingHorizontal: 20,
    marginTop: 14,
  },
  offlineBanner: {
    marginHorizontal: 20,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,194,75,0.25)",
    backgroundColor: colors.amberSoft,
  },
  offlineText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 15,
    color: colors.amber,
  },
  retryText: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 1,
    color: colors.amber,
  },
  sectionRow: {
    paddingHorizontal: 20,
    marginTop: 26,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  overline: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 2,
    color: colors.green,
  },
  sectionSub: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
  },
  refreshButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipRow: {
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 20,
    marginTop: 14,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.035)",
  },
  chipActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  chipText: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 0.8,
    color: colors.textDim,
  },
  chipTextActive: {
    color: "#04140C",
  },
  list: {
    paddingHorizontal: 20,
    marginTop: 16,
    gap: 11,
  },
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 6,
    marginBottom: 1,
  },
  monthText: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 1.4,
    color: colors.textMuted,
  },
  monthLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.line,
  },
  noteCard: {
    marginHorizontal: 20,
    marginTop: 14,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.03)",
    flexDirection: "row",
    gap: 11,
    alignItems: "flex-start",
  },
  noteText: {
    flex: 1,
    gap: 3,
  },
  noteTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 13,
    color: colors.text,
  },
  noteBody: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
  },
  footer: {
    marginTop: 30,
    paddingHorizontal: 20,
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
  },
  footerLink: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 0.9,
    color: colors.textDim,
  },
  footerDot: {
    color: colors.textMuted,
    fontSize: 9,
  },
  footerUpdated: {
    width: "100%",
    textAlign: "center",
    fontFamily: fonts.mono,
    fontSize: 8,
    color: colors.textMuted,
    marginTop: 2,
  },
  footerNote: {
    width: "100%",
    textAlign: "center",
    fontFamily: fonts.body,
    fontSize: 9.5,
    lineHeight: 14,
    color: colors.textMuted,
    marginTop: 4,
  },
  errorCard: {
    marginHorizontal: 20,
    marginTop: 18,
    padding: 22,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,194,75,0.22)",
    backgroundColor: colors.surface,
    alignItems: "center",
    gap: 9,
  },
  errorIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.amberSoft,
    borderWidth: 1,
    borderColor: "rgba(255,194,75,0.25)",
  },
  errorTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    color: colors.text,
    marginTop: 4,
  },
  errorBody: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textDim,
    textAlign: "center",
  },
  emptyCard: {
    marginHorizontal: 20,
    marginTop: 18,
    padding: 20,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: "center",
    overflow: "hidden",
  },
  emptyRadar: {
    width: 150,
    height: 150,
    overflow: "hidden",
    marginBottom: 8,
  },
  emptyRadarInner: {
    left: -235,
    top: -235,
  },
  emptyTitle: {
    fontFamily: fonts.display,
    fontSize: 21,
    color: colors.text,
    textAlign: "center",
    marginTop: 7,
  },
  emptyBody: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textDim,
    textAlign: "center",
    marginTop: 7,
    marginBottom: 14,
  },
  primaryButton: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: colors.green,
  },
  primaryButtonText: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 1.1,
    color: "#04140C",
  },
});

export function showAbout() {
  Alert.alert(
    "About LR Events",
    [
      "LR Events turns the myVATSIM event feed into a focused radar for Romania and Chișinău.",
      "Romania is detected from any LR airport (LROP, LRCL, LRTR, …). Chișinău is LUKK, which sits in the LUUU FIR covered by vACC Romania.",
      "ATC bookings come from VATSIM's central booking system. Some vACCs run their own local booking tools, so a position without a central booking may still be staffed.",
      "Data belongs to VATSIM and its divisions. This is an unofficial companion app, not affiliated with VATSIM or ROMATSA.",
    ].join("\n\n"),
    [{ text: "Got it", style: "default" }],
  );
}
