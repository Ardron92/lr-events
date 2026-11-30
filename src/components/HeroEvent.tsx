import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";

import { colors, fonts, gradients } from "../theme";
import type { FeedEvent } from "../types";
import { countdown, dateParts, zuluRange } from "../lib/dates";
import { regionLabel } from "../lib/events";
import { isRomanianAirport, isChisinauAirport } from "../lib/airports";
import { tap } from "../lib/haptics";
import { PulseDot, Tag } from "./Tag";
import { RadarBackdrop } from "./RadarBackdrop";

export function HeroEvent({
  event,
  onPress,
  now,
}: {
  event: FeedEvent;
  onPress: () => void;
  now: number;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setImageFailed(false);
  }, [event.id]);

  const parts = dateParts(event.startsAt);
  const cd = countdown(event.startsAt, event.endsAt, now);
  const isLive = cd.phase === "live";
  const tracked = event.airportsInfo.filter(
    (a) => isRomanianAirport(a.icao) || isChisinauAirport(a.icao),
  );
  const bookingCount = event.bookings.length;

  const pressIn = () =>
    Animated.spring(scale, {
      toValue: 0.985,
      speed: 28,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  const pressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      speed: 24,
      bounciness: 5,
      useNativeDriver: true,
    }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Next event: ${event.name}`}
        onPress={() => {
          tap("medium");
          onPress();
        }}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={[styles.hero, isLive && styles.heroLive]}
      >
        <View style={styles.cover}>
          {event.banner && !imageFailed ? (
            <Image
              source={{ uri: event.banner }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={450}
              cachePolicy="memory-disk"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <RadarBackdrop style={styles.fallbackRadar} opacity={0.55} />
          )}

          <LinearGradient
            colors={["rgba(4,10,18,0.48)", "rgba(4,10,18,0.18)", "rgba(10,22,38,0.62)", colors.surface]}
            locations={[0, 0.35, 0.72, 1]}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={["rgba(4,10,18,0.78)", "rgba(4,10,18,0)"]}
            style={styles.topScrim}
          />

          <View style={styles.topRow}>
            <View style={styles.kicker}>
              {isLive ? <PulseDot size={6} /> : <View style={styles.kickerDot} />}
              <Text style={styles.kickerText}>{isLive ? "LIVE NOW" : "NEXT EVENT"}</Text>
            </View>
            <View style={[styles.countdown, isLive && styles.countdownLive]}>
              <Text style={[styles.countdownText, isLive && styles.countdownTextLive]}>
                {cd.compact}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.tagRow}>
            <Tag
              label={regionLabel(event.region)}
              tone={event.region === "MD" ? "amber" : "blue"}
            />
            <Tag
              label={`${bookingCount} ATC ${bookingCount === 1 ? "BOOKING" : "BOOKINGS"}`}
              tone={bookingCount > 0 ? "green" : "neutral"}
            />
          </View>

          <Text style={styles.title} numberOfLines={3}>
            {event.name}
          </Text>

          <Text style={styles.datetime}>
            {parts.weekdayLong}, {parts.day} {parts.monthLong} · {zuluRange(event.startsAt, event.endsAt)}
          </Text>

          <View style={styles.airportRow}>
            {tracked.slice(0, 3).map((airport) => (
              <View key={airport.icao} style={styles.airportChip}>
                <Text style={styles.airportFlag}>{airport.flag}</Text>
                <Text style={styles.airportCode}>{airport.icao}</Text>
                <Text style={styles.airportCity} numberOfLines={1}>
                  {airport.city}
                </Text>
              </View>
            ))}
            {tracked.length > 3 ? (
              <View style={styles.airportChip}>
                <Text style={styles.airportCode}>+{tracked.length - 3}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.ctaRow}>
            <LinearGradient
              colors={gradients.greenButton}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cta}
            >
              <Text style={styles.ctaText}>VIEW BRIEFING</Text>
              <Ionicons name="arrow-forward" size={14} color="#04140C" />
            </LinearGradient>
            <View style={styles.hint}>
              <Text style={styles.hintText}>full details</Text>
              <Ionicons name="chevron-forward" size={13} color={colors.textMuted} />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: 30,
    overflow: "hidden",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 18 },
  },
  heroLive: {
    borderColor: colors.greenLine,
  },
  cover: {
    height: 226,
    backgroundColor: colors.surfaceAlt,
  },
  fallbackRadar: {
    top: -150,
    left: "50%",
    marginLeft: -310,
  },
  topScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 110,
  },
  topRow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
  },
  kicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    backgroundColor: "rgba(4,10,18,0.55)",
  },
  kickerDot: {
    width: 5,
    height: 5,
    borderRadius: 5,
    backgroundColor: colors.amber,
  },
  kickerText: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 1.4,
    color: colors.text,
  },
  countdown: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(4,10,18,0.62)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  countdownLive: {
    backgroundColor: colors.greenSoft,
    borderColor: colors.greenLine,
  },
  countdownText: {
    fontFamily: fonts.monoBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.text,
  },
  countdownTextLive: {
    color: colors.green,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 16,
    gap: 9,
  },
  tagRow: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 31,
    letterSpacing: -0.6,
    color: colors.text,
  },
  datetime: {
    fontFamily: fonts.mono,
    fontSize: 10,
    lineHeight: 15,
    letterSpacing: 0.2,
    color: colors.textDim,
  },
  airportRow: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  airportChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },
  airportFlag: {
    fontSize: 9,
  },
  airportCode: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 0.6,
    color: colors.text,
  },
  airportCity: {
    fontFamily: fonts.body,
    fontSize: 9,
    color: colors.textDim,
    maxWidth: 74,
  },
  ctaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  ctaText: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 1.1,
    color: "#04140C",
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  hintText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.6,
    color: colors.textMuted,
  },
});
