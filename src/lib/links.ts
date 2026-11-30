import { Linking } from "react-native";

export async function openUrl(url: string) {
  if (!url) return;
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) await Linking.openURL(url);
  } catch {
    // A failed external link should never crash the briefing.
  }
}
