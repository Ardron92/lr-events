import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../theme";
import type { Booking, MemberInfo } from "../types";
import { bookingRole, ratingLabel, ROLE_LABEL } from "../lib/events";
import { durationLabel, localRange, parseVatsimDate, zuluRange } from "../lib/dates";
import { Tag } from "./Tag";

const ROLE_COLOR: Record<string, string> = {
  DEL: colors.textDim,
  GND: colors.textDim,
  TWR: colors.amber,
  APP: colors.green,
  DEP: colors.green,
  CTR: colors.blue,
  FSS: colors.amber,
  OTHER: colors.textDim,
};

function ratingTone(rating: string | null) {
  if (!rating) return "neutral" as const;
  if (rating.startsWith("C") || rating.startsWith("I")) return "blue" as const;
  if (rating.startsWith("S")) return "amber" as const;
  return "neutral" as const;
}

export function BookingRow({
  booking,
  member,
}: {
  booking: Booking;
  member?: MemberInfo;
}) {
  const role = bookingRole(booking.callsign);
  const roleColor = ROLE_COLOR[role] ?? colors.textDim;
  const rating = ratingLabel(member?.rating);
  const start = parseVatsimDate(booking.start);
  const end = parseVatsimDate(booking.end);
  const typeLabel = booking.type && booking.type !== "booking" ? booking.type.toUpperCase() : null;

  return (
    <View style={styles.card}>
      <View style={[styles.roleBox, { borderColor: `${roleColor}55`, backgroundColor: `${roleColor}14` }]}>
        <Text style={[styles.roleCode, { color: roleColor }]}>{role === "OTHER" ? "ATC" : role}</Text>
      </View>

      <View style={styles.center}>
        <View style={styles.callRow}>
          <Text style={styles.callsign}>{booking.callsign}</Text>
          {typeLabel ? <Tag label={typeLabel} tone="amber" /> : null}
        </View>
        <Text style={styles.role}>
          {ROLE_LABEL[role]} · {zuluRange(start, end)}
        </Text>
        <Text style={styles.sub}>
          {localRange(start, end)} local · {durationLabel(start, end)}
        </Text>
      </View>

      <View style={styles.right}>
        {rating ? (
          <Tag label={rating} tone={ratingTone(rating)} />
        ) : (
          <Tag label="ATC" tone="neutral" />
        )}
        <Text style={styles.cid}>CID {booking.cid}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  roleBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  roleCode: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 0.5,
  },
  center: {
    flex: 1,
    gap: 2,
  },
  callRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  callsign: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 0.3,
    color: colors.text,
  },
  role: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textDim,
  },
  sub: {
    fontFamily: fonts.mono,
    fontSize: 8.5,
    letterSpacing: 0.1,
    color: colors.textMuted,
  },
  right: {
    alignItems: "flex-end",
    gap: 5,
  },
  cid: {
    fontFamily: fonts.mono,
    fontSize: 8,
    color: colors.textMuted,
  },
});
