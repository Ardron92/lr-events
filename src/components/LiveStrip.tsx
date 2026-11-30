import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { colors, fonts } from "../theme";
import type { LiveController } from "../types";
import { openUrl } from "../lib/links";
import { PulseDot } from "./Tag";

export function LiveStrip({ controllers }: { controllers: LiveController[] }) {
  if (controllers.length === 0) return null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <PulseDot size={6} />
          <Text style={styles.title}>LIVE ATC</Text>
          <Text style={styles.subtitle}>ROMANIA & CHIȘINĂU</Text>
        </View>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Open VATSIM Radar"
          hitSlop={8}
          onPress={() => void openUrl("https://vatsim-radar.com")}
          style={styles.radarLink}
        >
          <Text style={styles.radarText}>RADAR</Text>
          <Ionicons name="open-outline" size={11} color={colors.green} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {controllers.map((controller) => (
          <View key={`${controller.callsign}-${controller.cid}`} style={styles.pill}>
            <View style={styles.pillTop}>
              <Text style={styles.callsign}>{controller.callsign}</Text>
              <View style={styles.liveDot} />
            </View>
            <Text style={styles.name} numberOfLines={1}>
              {controller.name}
            </Text>
            <Text style={styles.frequency}>{controller.frequency}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(67,245,165,0.22)",
    backgroundColor: "rgba(10,30,34,0.72)",
    padding: 13,
    gap: 11,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  title: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 1.2,
    color: colors.green,
  },
  subtitle: {
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 0.8,
    color: colors.textMuted,
  },
  radarLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  radarText: {
    fontFamily: fonts.monoBold,
    fontSize: 8,
    letterSpacing: 1,
    color: colors.green,
  },
  scroll: {
    gap: 8,
    paddingRight: 6,
  },
  pill: {
    minWidth: 120,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    gap: 2,
  },
  pillTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  callsign: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    letterSpacing: 0.4,
    color: colors.text,
  },
  liveDot: {
    width: 4,
    height: 4,
    borderRadius: 4,
    backgroundColor: colors.green,
  },
  name: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textDim,
    maxWidth: 150,
  },
  frequency: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.green,
  },
});
