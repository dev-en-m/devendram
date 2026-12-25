import { Appearance } from "react-native";

export const palettes = {
  light: {
    background: "#ffffff",
    ink: "#101828",
    text: "#1e2939",
    prose: "#364153",
    muted: "#6a7282",
    rule: "#e5e7eb",
    faint: "#f3f4f6",
    surface: "#fafafa",
    link: "#15803d",
    mark: "#15803d",
    onMark: "#ffffff",
    danger: "#9a3b2e",
  },
  dark: {
    background: "#101828",
    ink: "#ffffff",
    text: "#ffffff",
    prose: "#d1d5dc",
    muted: "#99a1af",
    rule: "#364153",
    faint: "#27272a",
    surface: "#1a2234",
    link: "#4ade80",
    mark: "#4ade80",
    onMark: "#101828",
    danger: "#d9776a",
  },
};

export const colors = palettes[Appearance.getColorScheme() === "dark" ? "dark" : "light"];

export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  bold: "Inter_700Bold",
  serif: "PTSerif_400Regular",
  serifBold: "PTSerif_700Bold",
};

export const space = { gutter: 20, top: 56, bottom: 32 };

export const type = {
  title: { fontSize: 17, lineHeight: 26, fontFamily: fonts.bold, color: colors.ink },
  body: { fontSize: 16, lineHeight: 28, fontFamily: fonts.serif, color: colors.prose },
  small: { fontSize: 14, lineHeight: 20, fontFamily: fonts.regular, color: colors.muted },
};

export const link = {
  color: colors.link,
  textDecorationLine: "underline",
};

export const input = {
  ...type.body,
  color: colors.text,
  minHeight: 44,
  paddingVertical: 8,
  paddingHorizontal: 12,
  borderWidth: 1,
  borderColor: colors.rule,
  borderRadius: 4,
};

export const row = { paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.faint };
