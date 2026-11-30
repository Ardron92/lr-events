import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { colors } from "../theme";

const SIZE = 620;

const BLIPS = [
  { x: 0.66, y: 0.28, color: colors.green, delay: 0 },
  { x: 0.38, y: 0.7, color: colors.green, delay: 700 },
  { x: 0.74, y: 0.63, color: colors.amber, delay: 1200 },
  { x: 0.27, y: 0.37, color: colors.green, delay: 400 },
  { x: 0.53, y: 0.82, color: colors.green, delay: 1600 },
];

export function RadarBackdrop({
  style,
  opacity = 0.5,
}: {
  style?: StyleProp<ViewStyle>;
  opacity?: number;
}) {
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const sweep = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 10_000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const blip = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    sweep.start();
    blip.start();
    return () => {
      sweep.stop();
      blip.stop();
    };
  }, [pulse, spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const blipOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.95] });

  return (
    <View pointerEvents="none" style={[styles.host, { opacity }, style]}>
      <View style={styles.radar}>
        {[1, 0.78, 0.56, 0.34, 0.14].map((scale) => {
          const size = SIZE * scale;
          return (
            <View
              key={scale}
              style={[
                styles.ring,
                {
                  width: size,
                  height: size,
                  borderRadius: size / 2,
                  top: (SIZE - size) / 2,
                  left: (SIZE - size) / 2,
                },
              ]}
            />
          );
        })}
        <View style={styles.crossH} />
        <View style={styles.crossV} />
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }] }]}>
          <LinearGradient
            colors={["rgba(67,245,165,0.5)", "rgba(67,245,165,0.0)"]}
            style={styles.sweep}
          />
        </Animated.View>
        {BLIPS.map((blip, index) => (
          <Animated.View
            key={index}
            style={[
              styles.blip,
              {
                left: SIZE * blip.x,
                top: SIZE * blip.y,
                backgroundColor: blip.color,
                shadowColor: blip.color,
                opacity: blipOpacity,
              },
            ]}
          />
        ))}
        <View style={styles.core} />
      </View>
    </View>
  );
}

export function RadarMark({ size = 36 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      {[1, 0.66, 0.36].map((scale) => (
        <View
          key={scale}
          style={{
            position: "absolute",
            width: size * scale,
            height: size * scale,
            borderRadius: (size * scale) / 2,
            borderWidth: 1,
            borderColor: "rgba(67,245,165,0.28)",
          }}
        />
      ))}
      <View
        style={{
          width: size * 0.13,
          height: size * 0.13,
          borderRadius: size,
          backgroundColor: colors.green,
          shadowColor: colors.green,
          shadowOpacity: 0.9,
          shadowRadius: 8,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    width: SIZE,
    height: SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  radar: {
    width: SIZE,
    height: SIZE,
  },
  ring: {
    position: "absolute",
    borderWidth: 1,
    borderColor: "rgba(67,245,165,0.15)",
  },
  crossH: {
    position: "absolute",
    top: SIZE / 2,
    left: 0,
    width: SIZE,
    height: 1,
    backgroundColor: "rgba(67,245,165,0.1)",
  },
  crossV: {
    position: "absolute",
    left: SIZE / 2,
    top: 0,
    height: SIZE,
    width: 1,
    backgroundColor: "rgba(67,245,165,0.1)",
  },
  sweep: {
    position: "absolute",
    left: SIZE / 2 - 0.75,
    top: 0,
    width: 1.5,
    height: SIZE / 2,
  },
  blip: {
    position: "absolute",
    width: 4,
    height: 4,
    borderRadius: 4,
    shadowOpacity: 0.9,
    shadowRadius: 7,
  },
  core: {
    position: "absolute",
    left: SIZE / 2 - 3,
    top: SIZE / 2 - 3,
    width: 6,
    height: 6,
    borderRadius: 6,
    backgroundColor: colors.green,
  },
});
