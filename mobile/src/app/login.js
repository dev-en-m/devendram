import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "../auth";
import { colors, fonts, space, type } from "../theme";

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [value, setValue] = useState("");
  const [failed, setFailed] = useState(false);

  const submit = async () => {
    if (await login(value)) router.replace("/");
    else setFailed(true);
  };

  return (
    <View style={styles.screen}>
      <Text style={styles.brand}>Devendra</Text>
      <View style={styles.center}>
        <Text style={styles.title}>Log in</Text>
        <Text style={styles.lede}>Your gems and essays, in one quiet place.</Text>
        <Text style={styles.label}>API token</Text>
        <TextInput
          accessibilityLabel="API token"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          value={value}
          onChangeText={setValue}
          style={styles.input}
        />
        {failed ? <Text style={styles.error}>That token does not work.</Text> : null}
        <Pressable onPress={submit} style={styles.button}>
          <Text style={styles.buttonText}>Continue</Text>
        </Pressable>
      </View>
      <Text style={styles.footer}>Stored on this phone only.</Text>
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
  brand: { ...type.body, fontFamily: fonts.semibold, color: colors.text },
  center: { flex: 1, justifyContent: "center" },
  title: { ...type.title, color: colors.text, marginBottom: 8 },
  lede: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 26, color: colors.muted, marginBottom: 36 },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: colors.muted,
  },
  input: {
    ...type.body,
    color: colors.text,
    marginTop: 6,
    marginBottom: 32,
    paddingVertical: 8,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    letterSpacing: 1.7,
  },
  error: { ...type.small, color: colors.danger, marginTop: -20, marginBottom: 20 },
  button: { alignSelf: "flex-start" },
  buttonText: { ...type.body, color: colors.text, textDecorationLine: "underline", textDecorationColor: colors.line },
  footer: { ...type.small, color: colors.muted },
});
