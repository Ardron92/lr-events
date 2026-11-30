import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";

import { colors } from "./src/theme";
import { fontAssets } from "./src/fonts";
import { useFeed } from "./src/hooks/useFeed";
import { HomeScreen, showAbout } from "./src/screens/HomeScreen";
import { EventDetailModal } from "./src/screens/EventDetailModal";
import { RadarMark } from "./src/components/RadarBackdrop";

if (Platform.OS !== "web") {
  void SplashScreen.preventAutoHideAsync().catch(() => {});
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const feed = useFeed();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);

  useEffect(() => {
    if ((fontsLoaded || fontError) && Platform.OS !== "web") {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  const selected = feed.events.find((event) => event.id === selectedId) ?? null;

  if (!fontsLoaded && !fontError) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}>
        <RadarMark size={54} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <HomeScreen
        events={feed.events}
        live={feed.live}
        loading={feed.loading}
        refreshing={feed.refreshing}
        error={feed.error}
        lastUpdated={feed.lastUpdated}
        onRefresh={() => void feed.refresh("manual")}
        onSelect={(id) => {
          setSelectedId(id);
          setDetailVisible(true);
        }}
        onInfo={showAbout}
      />
      <EventDetailModal
        key={selectedId ?? "empty"}
        event={selected}
        visible={detailVisible && selected !== null}
        members={feed.members}
        live={feed.live}
        bookingsError={feed.bookingsError}
        refreshing={feed.refreshing}
        onRefresh={() => void feed.refresh("manual")}
        onClose={() => setDetailVisible(false)}
      />
    </SafeAreaProvider>
  );
}
