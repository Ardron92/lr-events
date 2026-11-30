export const colors = {
  bg: "#040A12",
  bgTop: "#081524",
  surface: "#0A1626",
  surfaceAlt: "#0D1B2E",
  surfaceRaised: "#102238",
  line: "rgba(148, 178, 214, 0.14)",
  lineStrong: "rgba(148, 178, 214, 0.26)",
  text: "#F3F8FF",
  textDim: "#A9BCD4",
  textMuted: "#6F87A3",
  green: "#43F5A5",
  greenSoft: "rgba(67, 245, 165, 0.12)",
  greenLine: "rgba(67, 245, 165, 0.35)",
  amber: "#FFC24B",
  amberSoft: "rgba(255, 194, 75, 0.12)",
  blue: "#54A7FF",
  blueSoft: "rgba(84, 167, 255, 0.12)",
  red: "#FF5F6D",
  redSoft: "rgba(255, 95, 109, 0.12)",
  roBlue: "#2E6BFF",
  roYellow: "#FFD34D",
  roRed: "#FF4D5E",
  white: "#FFFFFF",
  black: "#000000",
  overlay: "rgba(4, 10, 18, 0.72)",
  scrim: "rgba(4, 10, 18, 0.96)",
} as const;

export const gradients = {
  screen: [colors.bgTop, colors.bg, colors.bg] as const,
  hero: [
    "rgba(4, 10, 18, 0.05)",
    "rgba(4, 10, 18, 0.45)",
    "rgba(4, 10, 18, 0.97)",
  ] as const,
  greenButton: ["#5CFFB8", "#2BDD87"] as const,
  card: ["rgba(20, 40, 66, 0.92)", "rgba(8, 20, 35, 0.96)"] as const,
  tricolor: [colors.roBlue, colors.roYellow, colors.roRed] as const,
};

export const radii = {
  xs: 8,
  sm: 12,
  md: 18,
  lg: 24,
  xl: 30,
  pill: 999,
} as const;

export const fonts = {
  display: "SpaceGrotesk_700Bold",
  displaySemi: "SpaceGrotesk_600SemiBold",
  bodyMedium: "SpaceGrotesk_500Medium",
  body: "SpaceGrotesk_400Regular",
  mono: "JetBrainsMono_400Regular",
  monoMedium: "JetBrainsMono_500Medium",
  monoBold: "JetBrainsMono_700Bold",
} as const;

export const cardShadow = {
  shadowColor: "#000000",
  shadowOpacity: 0.42,
  shadowRadius: 24,
  shadowOffset: { width: 0, height: 14 },
  elevation: 14,
} as const;
