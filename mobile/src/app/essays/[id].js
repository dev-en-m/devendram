import { Link, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../../auth";
import { describeError, statusLabel } from "../../../../shared/essays.js";
import { getEssay } from "../../essays";
import { colors, space, type } from "../../theme";

export default function Essay() {
  const { id } = useLocalSearchParams();
  const { token, logout } = useAuth();
  const [essay, setEssay] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getEssay(token, id)
      .then(setEssay)
      .catch((e) => {
        if (e.message === "unauthorized") logout();
        setError(describeError(e));
      });
  }, [token, id, logout]);

  const paragraphs = (essay?.body ?? "").split(/\n\s*\n/).filter((p) => p.trim());

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.bar}>
        <Link href="/essays" style={styles.back}>
          ← Essays
        </Link>
        <Link href={`/write?id=${id}`} style={styles.edit}>
          Edit
        </Link>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {essay ? (
        <View>
          <Text style={styles.title}>{essay.title}</Text>
          <Text style={styles.status}>{statusLabel(essay)}</Text>
          {paragraphs.map((p, i) => (
            <Text key={i} style={styles.para}>
              {p}
            </Text>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: space.top, paddingHorizontal: space.gutter, paddingBottom: space.bottom },
  bar: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  back: { ...type.small, fontSize: 15, color: colors.muted },
  edit: {
    ...type.small,
    fontSize: 15,
    color: colors.text,
    textDecorationLine: "underline",
    textDecorationColor: colors.line,
  },
  title: { ...type.title, color: colors.text, marginTop: 40, marginBottom: 4 },
  status: { ...type.small, color: colors.muted, marginBottom: 28 },
  para: { ...type.body, color: colors.text, marginBottom: 20 },
  error: { ...type.body, color: colors.muted, marginTop: 40 },
});
