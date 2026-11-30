import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View, type ViewStyle } from "react-native";

import { colors } from "../theme";

export function Skeleton({
  height,
  width,
  radius = 12,
  style,
}: {
  height: number;
  width?: number | `${number}%`;
  radius?: number;
  style?: ViewStyle;
}) {
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(value, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [value]);

  const opacity = value.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.7] });

  return (
    <Animated.View
      style={[
        styles.block,
        { height, width: width ?? "100%", borderRadius: radius, opacity },
        style,
      ]}
    />
  );
}

export function HomeSkeleton() {
  return (
    <View style={styles.wrap}>
      <Skeleton height={410} radius={30} />
      <View style={styles.row}>
        <Skeleton height={74} radius={18} />
      </View>
      <Skeleton height={16} width="38%" radius={8} />
      <Skeleton height={112} radius={22} />
      <Skeleton height={112} radius={22} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: colors.surfaceRaised,
  },
  wrap: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 14,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
});
