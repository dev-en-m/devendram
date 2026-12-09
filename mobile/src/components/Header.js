import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, type } from "../theme";

const links = [
  { key: "gems", href: "/", label: "Gems" },
  { key: "essays", href: "/essays", label: "Essays" },
  { key: "board", href: "/board", label: "Board" },
];

export default function Header({ current }) {
  return (
    <View style={styles.row}>
      <Text style={styles.brand}>Devendra</Text>
      <View style={styles.nav}>
        {links.map(({ key, href, label }) => (
          <Link key={key} href={href} style={[styles.link, { color: key === current ? colors.text : colors.muted }]}>
            {label}
          </Link>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  brand: { ...type.body, fontFamily: fonts.semibold, color: colors.text },
  nav: { flexDirection: "row", gap: 22 },
  link: type.body,
});
