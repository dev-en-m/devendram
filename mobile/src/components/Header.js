import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "../theme";

export default function Header() {
  return (
    <View style={styles.row}>
      <View style={styles.monogram} accessible={false} importantForAccessibility="no-hide-descendants">
        <Text style={styles.initials}>DM</Text>
      </View>
      <Text style={styles.name}>Devendra Mulewa</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 32 },
  monogram: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.mark,
  },
  initials: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.5, color: colors.onMark },
  name: {
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 26,
    letterSpacing: 0.425,
    textTransform: "uppercase",
    color: colors.text,
  },
});
