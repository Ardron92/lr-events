import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../theme";
import type { AirportInfo } from "../types";
import { isChisinauAirport, isRomanianAirport } from "../lib/airports";
import { Tag } from "./Tag";

export function AirportRow({ airport }: { airport: AirportInfo }) {
  const tracked = isRomanianAirport(airport.icao) || isChisinauAirport(airport.icao);

  return (
    <View style={[styles.row, tracked && styles.tracked]}>
      <View style={styles.flagBox}>
        <Text style={styles.flag}>{airport.flag}</Text>
      </View>
      <View style={styles.center}>
        <View style={styles.titleRow}>
          <Text style={styles.icao}>{airport.icao}</Text>
          <Text style={styles.name} numberOfLines={1}>
            {airport.name}
          </Text>
        </View>
        <Text style={styles.sub}>
          {airport.city}
          {airport.fir ? ` · ${airport.fir} ${airport.firName}` : ` · ${airport.country}`}
        </Text>
      </View>
      <Tag label={tracked ? "TRACKED" : "PARTNER"} tone={tracked ? "green" : "neutral"} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    opacity: 0.72,
  },
  tracked: {
    opacity: 1,
    borderColor: "rgba(67,245,165,0.24)",
    backgroundColor: "rgba(12,30,34,0.7)",
  },
  flagBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: colors.line,
  },
  flag: {
    fontSize: 14,
  },
  center: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 7,
  },
  icao: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 0.5,
    color: colors.text,
  },
  name: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textDim,
    flex: 1,
  },
  sub: {
    fontFamily: fonts.mono,
    fontSize: 8.5,
    color: colors.textMuted,
  },
});
