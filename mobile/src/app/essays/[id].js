import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../../auth";
import Button from "../../components/Button";
import { describeError, statusLabel } from "../../../../shared/essays.js";
import { deleteEssay, getEssay } from "../../essays";
import { colors, link, space, type } from "../../theme";

export default function Essay() {
  const { id } = useLocalSearchParams();
  const { token, logout } = useAuth();
  const [essay, setEssay] = useState(null);
  const [error, setError] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const router = useRouter();

  const fail = (e) => {
    if (e.message === "unauthorized") logout();
    setError(describeError(e));
  };

  useEffect(() => {
    getEssay(token, id).then(setEssay).catch(fail);
  }, [token, id, logout]);

  const remove = () => {
    setConfirming(false);
    deleteEssay(token, id)
      .then(() => router.dismissTo("/essays"))
      .catch(fail);
  };

  const paragraphs = (essay?.body ?? "").split(/\n\s*\n/).filter((p) => p.trim());

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.bar}>
        <Link dismissTo href="/essays" style={styles.back}>
          ← Essays
        </Link>
        <Link href={`/write?id=${id}`} style={styles.edit}>
          Edit
        </Link>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {essay ? (
        <View>
          <Text style={type.title}>{essay.title}</Text>
          <Text style={styles.status}>{statusLabel(essay)}</Text>
          {paragraphs.map((p, i) => (
            <Text key={i} style={styles.para}>
              {p}
            </Text>
          ))}
          {confirming ? (
            <View style={styles.confirm}>
              <Text style={type.small}>Delete this essay?</Text>
              <Button label="Yes, delete" kind="danger" onPress={remove} />
              <Button label="Cancel" onPress={() => setConfirming(false)} />
            </View>
          ) : (
            <Button label="Delete" kind="danger" onPress={() => setConfirming(true)} />
          )}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: space.top, paddingHorizontal: space.gutter, paddingBottom: space.bottom },
  bar: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  back: { ...type.small, paddingVertical: 12, paddingRight: 16 },
  edit: { ...type.small, ...link, paddingVertical: 12, paddingLeft: 16 },
  status: { ...type.small, marginTop: 4, marginBottom: 32 },
  para: { ...type.body, marginBottom: 20 },
  confirm: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16 },
  error: type.body,
});
