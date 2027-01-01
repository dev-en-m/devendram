import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "../auth";
import Button from "../components/Button";
import Header from "../components/Header";
import { colors, input, space, type } from "../theme";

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
      <Header />
      <View style={styles.center}>
        <Text style={type.title}>Log in</Text>
        <Text style={styles.lede}>Your gems and essays, in one quiet place.</Text>
        <Text style={type.small}>API token</Text>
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
        <Button label="Continue" kind="outline" onPress={submit} />
      </View>
      <Text style={type.small}>Stored on this phone only.</Text>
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
  center: { flex: 1, justifyContent: "center" },
  lede: { ...type.body, marginTop: 8, marginBottom: 32 },
  input: { ...input, marginTop: 4, marginBottom: 16 },
  error: { ...type.small, color: colors.danger, marginBottom: 16 },
});
