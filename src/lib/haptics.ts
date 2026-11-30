import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

export function tap(style: "light" | "medium" = "light") {
  if (Platform.OS === "web") return;
  const feedback =
    style === "medium"
      ? Haptics.ImpactFeedbackStyle.Medium
      : Haptics.ImpactFeedbackStyle.Light;
  void Haptics.impactAsync(feedback).catch(() => {});
}
