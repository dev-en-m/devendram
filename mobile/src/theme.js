import { Appearance } from "react-native";

export const palettes = {
  light: {
    background: "#fbfaf7",
    text: "#1c1c1a",
    muted: "#6b6962",
    line: "#d6d2c6",
    rule: "#e6e3da",
    danger: "#9a3b2e",
  },
  dark: {
    background: "#121211",
    text: "#e8e6df",
    muted: "#8d8b84",
    line: "#3a3a36",
    rule: "#2a2a27",
    danger: "#d9776a",
  },
};

export const colors = palettes[Appearance.getColorScheme() === "dark" ? "dark" : "light"];

export const fonts = { regular: "Figtree_400Regular", semibold: "Figtree_600SemiBold" };

export const space = { gutter: 28, top: 56, bottom: 32 };

export const type = {
  title: { fontSize: 24, lineHeight: 31, fontFamily: fonts.regular },
  body: { fontSize: 17, lineHeight: 29, fontFamily: fonts.regular },
  small: { fontSize: 13, lineHeight: 22, fontFamily: fonts.regular },
};
