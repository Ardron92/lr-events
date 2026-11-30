import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { colors, fonts } from "../theme";

type Tone = "green" | "amber" | "blue" | "red" | "neutral";

const TONES: Record<Tone, { bg: string; border: string; text: string }> = {
  green: { bg: colors.greenSoft, border: colors.greenLine, text: colors.green },
  amber: { bg: colors.amberSoft, border: "rgba(255,194,75,0.32)", text: colors.amber },
  blue: { bg: colors.blueSoft, border: "rgba(84,167,255,0.32)", text: colors.blue },
  red: { bg: colors.redSoft, border: "rgba(255,95,109,0.32)", text: colors.red },
  neutral: { bg: "rgba(255,255,255,0.06)", border: colors.line, text: colors.textDim },
};

export function Tag({
  label,
  tone = "neutral",
  dot = false,
  style,
}: {
  label: string;
  tone?: Tone;
  dot?: boolean;
  style?: ViewStyle;
}) {
  const palette = TONES[tone];
  return (
    <View
      style={[
        styles.tag,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      {dot ? <View style={[styles.dot, { backgroundColor: palette.text }]} /> : null}
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

export function PulseDot({
  color = colors.green,
  size = 7,
}: {
  color?: string;
  size?: number;
}) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(value, {
        toValue: 1,
        duration: 1600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [value]);

  const scale = value.interpolate({ inputRange: [0, 1], outputRange: [1, 2.8] });
  const opacity = value.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View
        style={{
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: color,
          transform: [{ scale }],
          opacity,
        }}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: color,
          shadowColor: color,
          shadowOpacity: 0.8,
          shadowRadius: 6,
        }}
      />
    </View>
  );
}

export function TricolorBar({ width = 34 }: { width?: number }) {
  return (
    <View style={{ flexDirection: "row", width, height: 2, borderRadius: 2, overflow: "hidden" }}>
      <View style={{ flex: 1, backgroundColor: colors.roBlue }} />
      <View style={{ flex: 1, backgroundColor: colors.roYellow }} />
      <View style={{ flex: 1, backgroundColor: colors.roRed }} />
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  label: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    letterSpacing: 0.9,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 4,
  },
});
