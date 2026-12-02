import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, space } from "../theme";

export default function Home() {
  return (
    <View style={styles.screen}>
      <Text style={styles.brand}>Devendra</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: space.top,
    paddingHorizontal: space.gutter,
    paddingBottom: space.bottom,
  },
  brand: { color: colors.text, fontFamily: fonts.semibold, fontSize: 17 },
});
