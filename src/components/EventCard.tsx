import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { colors, fonts } from "../theme";
import type { FeedEvent } from "../types";
import { dateParts, durationLabel, countdown, zuluRange } from "../lib/dates";
import { regionLabel } from "../lib/events";
import { isRomanianAirport, isChisinauAirport } from "../lib/airports";
import { tap } from "../lib/haptics";
import { Tag } from "./Tag";

export function EventCard({
  event,
  onPress,
  index = 0,
  now,
}: {
  event: FeedEvent;
  onPress: () => void;
  index?: number;
  now: number;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const enter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 460,
      delay: Math.min(index, 6) * 70,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter, index]);

  const parts = dateParts(event.startsAt);
  const cd = countdown(event.startsAt, event.endsAt, now);
  const isLive = cd.phase === "live";

  const tracked = event.airportsInfo.filter(
    (a) => isRomanianAirport(a.icao) || isChisinauAirport(a.icao),
  );
  const shown = tracked.slice(0, 3).map((a) => a.icao).join(" · ");
  const overflow = tracked.length - 3;
  const bookingCount = event.bookings.length;

  const pressIn = () => {
    Animated.spring(scale, {
      toValue: 0.975,
      speed: 30,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  };
  const pressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      speed: 26,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={{
        opacity: enter,
        transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
      }}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${event.name}, ${parts.short}, ${zuluRange(event.startsAt, event.endsAt)}`}
          onPress={() => {
            tap();
            onPress();
          }}
          onPressIn={pressIn}
          onPressOut={pressOut}
          style={[styles.card, isLive && styles.cardLive]}
        >
          <View style={[styles.dateTile, isLive && styles.dateTileLive]}>
            <Text style={styles.day}>{parts.day}</Text>
            <Text style={styles.month}>{parts.month}</Text>
            <View style={styles.dateRule} />
            <Text style={styles.weekday}>{parts.weekday}</Text>
          </View>

          <View style={styles.content}>
            <View style={styles.tags}>
              <Tag
                label={regionLabel(event.region)}
                tone={event.region === "MD" ? "amber" : "blue"}
              />
              {isLive ? <Tag label="LIVE" tone="green" dot /> : null}
            </View>

            <Text style={styles.title} numberOfLines={2}>
              {event.name}
            </Text>

            <View style={styles.metaRow}>
              <Ionicons name="time-outline" size={12} color={colors.textMuted} />
              <Text style={styles.meta}>
                {zuluRange(event.startsAt, event.endsAt)}
                <Text style={styles.metaFaint}> · {durationLabel(event.startsAt, event.endsAt)}</Text>
              </Text>
            </View>

            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={12} color={colors.textMuted} />
              <Text style={styles.meta} numberOfLines={1}>
                {shown}
                {overflow > 0 ? ` +${overflow}` : ""}
              </Text>
            </View>

            <View style={styles.bottomRow}>
              <View style={styles.bookingRow}>
                <Ionicons
                  name={bookingCount > 0 ? "radio-outline" : "ellipse-outline"}
                  size={11}
                  color={bookingCount > 0 ? colors.green : colors.textMuted}
                />
                <Text style={[styles.bookings, bookingCount > 0 && styles.bookingsActive]}>
                  {bookingCount > 0
                    ? `${bookingCount} ATC ${bookingCount === 1 ? "BOOKING" : "BOOKINGS"}`
                    : "NO ATC BOOKINGS YET"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: 14,
    padding: 13,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  cardLive: {
    borderColor: colors.greenLine,
    backgroundColor: "rgba(12, 34, 38, 0.86)",
  },
  dateTile: {
    width: 60,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dateTileLive: {
    backgroundColor: colors.greenSoft,
    borderColor: colors.greenLine,
  },
  day: {
    fontFamily: fonts.display,
    fontSize: 25,
    lineHeight: 27,
    color: colors.text,
  },
  month: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 1.4,
    color: colors.textDim,
    marginTop: 1,
  },
  dateRule: {
    width: 18,
    height: 1,
    backgroundColor: colors.lineStrong,
    marginVertical: 7,
  },
  weekday: {
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 1.1,
    color: colors.textMuted,
  },
  content: {
    flex: 1,
    minHeight: 104,
    justifyContent: "space-between",
  },
  tags: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 17,
    lineHeight: 21,
    color: colors.text,
    marginTop: 6,
    marginBottom: 5,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  meta: {
    fontFamily: fonts.mono,
    fontSize: 9.5,
    letterSpacing: 0.2,
    color: colors.textDim,
  },
  metaFaint: {
    color: colors.textMuted,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  bookingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  bookings: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 0.8,
    color: colors.textMuted,
  },
  bookingsActive: {
    color: colors.green,
  },
});
