import { Pressable, StyleSheet, Text } from "react-native";
import { colors, link, type } from "../theme";

export default function Button({ label, onPress, kind = "plain", selected }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={{ left: 8, right: 8 }}
      onPress={onPress}
      style={[styles.button, kind === "outline" && styles.outline]}
    >
      <Text style={[type.small, styles[`${kind}Text`], selected && link]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 44, justifyContent: "center" },
  outline: {
    alignSelf: "flex-start",
    alignItems: "center",
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: 4,
  },
  outlineText: { color: colors.text },
  dangerText: { color: colors.danger },
});
