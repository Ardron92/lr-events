import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "../theme";
import type { FeedEvent, LiveController } from "../types";
import type { MemberMap } from "../hooks/useFeed";
import {
  countdown,
  dateParts,
  durationLabel,
  localRange,
  parseVatsimDate,
  zuluRange,
} from "../lib/dates";
import { regionLabel } from "../lib/events";
import { isChisinauAirport, isRomanianAirport, matchesEventPosition } from "../lib/airports";
import { openUrl } from "../lib/links";
import { tap } from "../lib/haptics";
import { useNow } from "../hooks/useNow";
import { RadarBackdrop } from "../components/RadarBackdrop";
import { PulseDot, Tag } from "../components/Tag";
import { BookingRow } from "../components/BookingRow";
import { AirportRow } from "../components/AirportRow";
import { RichText } from "../components/RichText";

export function EventDetailModal({
  event,
  visible,
  members,
  live,
  bookingsError,
  refreshing,
  onRefresh,
  onClose,
}: {
  event: FeedEvent | null;
  visible: boolean;
  members: MemberMap;
  live: LiveController[];
  bookingsError: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const now = useNow(30_000);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [event?.id]);

  const liveHere = useMemo(() => {
    if (!event) return [];
    return live.filter((controller) =>
      matchesEventPosition(
        controller.callsign,
        event.airportsInfo.map((a) => a.icao),
      ),
    );
  }, [event, live]);

  if (!event) return null;

  const parts = dateParts(event.startsAt);
  const cd = countdown(event.startsAt, event.endsAt, now);
  const isLive = cd.phase === "live";
  const tracked = event.airportsInfo.filter(
    (a) => isRomanianAirport(a.icao) || isChisinauAirport(a.icao),
  );
  const sortedAirports = [...event.airportsInfo].sort((a, b) => {
    const aTracked = isRomanianAirport(a.icao) || isChisinauAirport(a.icao);
    const bTracked = isRomanianAirport(b.icao) || isChisinauAirport(b.icao);
    return Number(bTracked) - Number(aTracked);
  });

  const share = async () => {
    tap();
    try {
      await Share.share({
        message: `${event.name}\n${parts.long} · ${zuluRange(event.startsAt, event.endsAt)}\n${event.link}`,
        url: event.link,
        title: event.name,
      });
    } catch {
      // The share sheet can be dismissed — nothing to handle.
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      allowSwipeDismissal
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={{ paddingBottom: insets.bottom + 34 }}
        >
          <View style={styles.hero}>
            {event.banner && !imageFailed ? (
              <Image
                source={{ uri: event.banner }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                transition={400}
                cachePolicy="memory-disk"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <RadarBackdrop style={styles.radar} opacity={0.55} />
            )}

            <LinearGradient
              colors={["rgba(4,10,18,0.58)", "rgba(4,10,18,0.04)", "rgba(4,10,18,0.94)"]}
              locations={[0, 0.36, 1]}
              style={StyleSheet.absoluteFill}
            />

            <View
              style={[
                styles.heroTop,
                { paddingTop: Platform.OS === "android" ? insets.top + 10 : 14 },
              ]}
            >
              <RoundButton icon="close" label="Close" onPress={onClose} />
              <RoundButton icon="share-outline" label="Share event" onPress={() => void share()} />
            </View>
          </View>

          <View style={styles.body}>
            <View style={styles.intro}>
              <View style={styles.tagRow}>
                <Tag
                  label={regionLabel(event.region)}
                  tone={event.region === "MD" ? "amber" : "blue"}
                />
                {isLive ? <Tag label="LIVE NOW" tone="green" dot /> : null}
                <Tag label={`${event.bookings.length} BOOKINGS`} tone={event.bookings.length > 0 ? "green" : "neutral"} />
              </View>
              <Text style={styles.title} numberOfLines={3}>{event.name}</Text>
              <Text style={styles.date}>{parts.long}</Text>
            </View>

            <View style={[styles.countdownCard, isLive && styles.countdownCardLive]}>
              <View style={styles.countdownLeft}>
                <View style={styles.countdownKicker}>
                  {isLive ? <PulseDot size={6} /> : <View style={styles.kickerDot} />}
                  <Text style={[styles.countdownLabel, isLive && styles.countdownLabelLive]}>
                    {isLive ? "HAPPENING NOW" : "COUNTDOWN"}
                  </Text>
                </View>
                <Text style={[styles.countdownValue, isLive && styles.countdownValueLive]}>
                  {cd.compact}
                </Text>
              </View>
              <View style={styles.countdownRight}>
                <Text style={styles.countdownMeta}>{cd.label}</Text>
                <Text style={styles.countdownMeta}>
                  {durationLabel(event.startsAt, event.endsAt)} event
                </Text>
              </View>
            </View>

            <View style={styles.statRow}>
              <Stat label="DATE" value={`${parts.day} ${parts.month}`} sub={parts.weekdayLong} />
              <Stat label="ZULU" value={zuluRange(event.startsAt, event.endsAt)} sub="UTC" />
              <Stat label="LOCAL" value={localRange(event.startsAt, event.endsAt)} sub="Bucharest" />
            </View>

            {event.short_description ? (
              <Text style={styles.lede}>{event.short_description.trim()}</Text>
            ) : null}

            {isLive && liveHere.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader title="LIVE NOW" right={<PulseDot size={6} />} />
                <View style={styles.bookingList}>
                  {liveHere.map((controller) => (
                    <LiveRow key={`${controller.callsign}-${controller.cid}`} controller={controller} />
                  ))}
                </View>
              </View>
            ) : null}

            <View style={styles.section}>
              <SectionHeader
                title="ATC BOOKINGS"
                right={
                  <Text
                    style={[
                      styles.sectionCount,
                      event.bookings.length === 0 && styles.sectionCountMuted,
                    ]}
                  >
                    {event.bookings.length} POSITION{event.bookings.length === 1 ? "" : "S"}
                  </Text>
                }
                subtitle="Central VATSIM bookings overlapping this event"
              />

              {bookingsError ? (
                <View style={styles.warning}>
                  <Ionicons name="alert-circle-outline" size={15} color={colors.amber} />
                  <Text style={styles.warningText}>
                    Bookings could not be refreshed — showing the last saved list.
                  </Text>
                  <Pressable onPress={onRefresh} hitSlop={8}>
                    {refreshing ? (
                      <ActivityIndicator size="small" color={colors.amber} />
                    ) : (
                      <Text style={styles.warningAction}>RETRY</Text>
                    )}
                  </Pressable>
                </View>
              ) : null}

              {event.bookings.length > 0 ? (
                <View style={styles.bookingList}>
                  {event.bookings.map((booking) => (
                    <BookingRow
                      key={booking.id}
                      booking={booking}
                      member={members[String(booking.cid)]}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.emptyBookings}>
                  <View style={styles.emptyIcon}>
                    <Ionicons name="calendar-clear-outline" size={20} color={colors.textDim} />
                  </View>
                  <Text style={styles.emptyTitle}>No ATC bookings published yet</Text>
                  <Text style={styles.emptyBody}>
                    Controllers may still staff this event. Bookings for Romanian and
                    Chișinău positions will show up here automatically.
                  </Text>
                  <Pressable
                    onPress={() => void openUrl("https://atc-bookings.vatsim.net")}
                    style={styles.ghostButton}
                  >
                    <Text style={styles.ghostButtonText}>OPEN BOOKING SYSTEM</Text>
                    <Ionicons name="open-outline" size={12} color={colors.textDim} />
                  </Pressable>
                </View>
              )}
              <Text style={styles.microNote}>
                Times are UTC; local times are Europe/Bucharest. A position without a central
                booking may still be staffed by the vACC.
              </Text>
            </View>

            <View style={styles.section}>
              <SectionHeader
                title="AIRPORTS"
                right={
                  <Text style={styles.sectionCount}>
                    {tracked.length} TRACKED / {event.airportsInfo.length}
                  </Text>
                }
                subtitle="LR = Romania · LUKK = Chișinău · partners shown for context"
              />
              <View style={styles.airportList}>
                {sortedAirports.map((airport) => (
                  <AirportRow key={airport.icao} airport={airport} />
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <SectionHeader title="BRIEFING" subtitle="Published by the event organiser" />
              <View style={styles.briefingCard}>
                <RichText
                  text={event.description?.trim() || event.short_description?.trim() || "No briefing published for this event."}
                />
              </View>
            </View>

            <View style={styles.actions}>
              <Pressable
                onPress={() => void openUrl(event.link)}
                style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
              >
                <Text style={styles.primaryText}>OPEN ON VATSIM</Text>
                <Ionicons name="arrow-forward" size={15} color="#04140C" />
              </Pressable>
              <Pressable
                onPress={() => void openUrl("https://atc-bookings.vatsim.net")}
                style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
              >
                <Ionicons name="calendar-outline" size={15} color={colors.text} />
                <Text style={styles.secondaryText}>ATC BOOKINGS</Text>
              </Pressable>
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Event {event.id} · {zuluRange(event.startsAt, event.endsAt)} zulu ·{" "}
                {localRange(event.startsAt, event.endsAt)} local
              </Text>
              <Text style={styles.footerText}>
                Data from myVATSIM and VATSIM ATC Bookings. Unofficial companion app.
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <BlurView intensity={45} tint="dark" style={styles.roundButton}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          tap();
          onPress();
        }}
        style={styles.roundButtonPress}
      >
        <Ionicons name={icon} size={19} color={colors.text} />
      </Pressable>
    </BlurView>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>
        {value}
      </Text>
      <Text style={styles.statSub} numberOfLines={1}>
        {sub}
      </Text>
    </View>
  );
}

function SectionHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderLeft}>
        <View style={styles.sectionMark} />
        <View>
          <Text style={styles.sectionTitle}>{title}</Text>
          {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      {right}
    </View>
  );
}

function LiveRow({ controller }: { controller: LiveController }) {
  const logon = parseVatsimDate(controller.logon_time);
  const since = Number.isNaN(logon.getTime()) ? "--:--" : logon.toISOString().slice(11, 16);

  return (
    <View style={styles.liveRow}>
      <View style={styles.liveIcon}>
        <PulseDot size={5} />
      </View>
      <View style={styles.liveText}>
        <Text style={styles.liveCallsign}>{controller.callsign}</Text>
        <Text style={styles.liveMeta}>
          {controller.name} · {controller.frequency}
        </Text>
      </View>
      <Text style={styles.liveSince}>SINCE {since}z</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  hero: {
    height: 252,
    backgroundColor: colors.surface,
    overflow: "hidden",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  radar: {
    top: -110,
    left: "50%",
    marginLeft: -310,
  },
  heroTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  roundButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: "hidden",
    backgroundColor: "rgba(4,10,18,0.46)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  roundButtonPress: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  intro: {
    gap: 7,
    marginBottom: 16,
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 29,
    lineHeight: 32,
    letterSpacing: -0.6,
    color: colors.text,
  },
  date: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.textDim,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  countdownCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  countdownCardLive: {
    borderColor: colors.greenLine,
    backgroundColor: "rgba(12,34,38,0.8)",
  },
  countdownLeft: {
    gap: 5,
  },
  countdownKicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  kickerDot: {
    width: 5,
    height: 5,
    borderRadius: 5,
    backgroundColor: colors.amber,
  },
  countdownLabel: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 1.2,
    color: colors.textMuted,
  },
  countdownLabelLive: {
    color: colors.green,
  },
  countdownValue: {
    fontFamily: fonts.monoBold,
    fontSize: 22,
    letterSpacing: 0.5,
    color: colors.text,
  },
  countdownValueLive: {
    color: colors.green,
  },
  countdownRight: {
    alignItems: "flex-end",
    gap: 3,
  },
  countdownMeta: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textMuted,
  },
  statRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 9,
  },
  stat: {
    flex: 1,
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.035)",
    gap: 3,
  },
  statLabel: {
    fontFamily: fonts.monoBold,
    fontSize: 7,
    letterSpacing: 1.2,
    color: colors.textMuted,
  },
  statValue: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    color: colors.text,
  },
  statSub: {
    fontFamily: fonts.body,
    fontSize: 8.5,
    color: colors.textMuted,
  },
  lede: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 21,
    color: colors.textDim,
    marginTop: 16,
  },
  section: {
    marginTop: 26,
    gap: 11,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  sectionMark: {
    width: 2,
    height: 20,
    borderRadius: 2,
    backgroundColor: colors.green,
  },
  sectionTitle: {
    fontFamily: fonts.monoBold,
    fontSize: 10,
    letterSpacing: 1.5,
    color: colors.text,
  },
  sectionSubtitle: {
    fontFamily: fonts.body,
    fontSize: 9.5,
    color: colors.textMuted,
    marginTop: 3,
  },
  sectionCount: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 0.8,
    color: colors.green,
  },
  sectionCountMuted: {
    color: colors.textMuted,
  },
  bookingList: {
    gap: 7,
  },
  liveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.greenLine,
    backgroundColor: "rgba(12,34,38,0.7)",
  },
  liveIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.greenSoft,
  },
  liveText: {
    flex: 1,
    gap: 2,
  },
  liveCallsign: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 0.3,
    color: colors.text,
  },
  liveMeta: {
    fontFamily: fonts.body,
    fontSize: 9.5,
    color: colors.textDim,
  },
  liveSince: {
    fontFamily: fonts.mono,
    fontSize: 7.5,
    letterSpacing: 0.4,
    color: colors.green,
  },
  warning: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,194,75,0.25)",
    backgroundColor: colors.amberSoft,
  },
  warningText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 14,
    color: colors.amber,
  },
  warningAction: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 0.8,
    color: colors.amber,
  },
  emptyBookings: {
    alignItems: "center",
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    borderStyle: "dashed",
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  emptyIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    marginBottom: 8,
  },
  emptyTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 14,
    color: colors.text,
  },
  emptyBody: {
    fontFamily: fonts.body,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 12,
  },
  ghostButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  ghostButtonText: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 0.8,
    color: colors.textDim,
  },
  microNote: {
    fontFamily: fonts.body,
    fontSize: 9,
    lineHeight: 13,
    color: colors.textMuted,
  },
  airportList: {
    gap: 7,
  },
  briefingCard: {
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 28,
  },
  primary: {
    flex: 1.2,
    height: 50,
    borderRadius: 15,
    backgroundColor: colors.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  primaryText: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 1,
    color: "#04140C",
  },
  secondary: {
    flex: 1,
    height: 50,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: "rgba(255,255,255,0.04)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  secondaryText: {
    fontFamily: fonts.monoBold,
    fontSize: 8.5,
    letterSpacing: 0.7,
    color: colors.text,
  },
  pressed: {
    opacity: 0.75,
  },
  footer: {
    marginTop: 22,
    alignItems: "center",
    gap: 5,
  },
  footerText: {
    fontFamily: fonts.body,
    fontSize: 9,
    lineHeight: 13,
    color: colors.textMuted,
    textAlign: "center",
  },
});
