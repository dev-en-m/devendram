import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "../auth";
import Button from "../components/Button";
import { describeError, statusLabel } from "../../../shared/essays.js";
import { getEssay, publishEssay, saveEssay, unpublishEssay } from "../essays";
import { colors, space, type } from "../theme";

const blank = { id: null, title: "", body: "", slug: "", published_at: null };
const SAVE_DELAY = 1500;

export default function Write() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { token, logout } = useAuth();
  const [draft, setDraft] = useState(blank);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const latest = useRef(draft);
  latest.current = draft;

  const fail = (error) => {
    if (error.message === "unauthorized") logout();
    setMessage(describeError(error));
  };

  useEffect(() => {
    if (id) getEssay(token, id).then(setDraft, fail);
  }, [id]);

  const save = async () => {
    if (!draft.title.trim()) {
      setMessage("Add a title to save.");
      return null;
    }
    const sent = draft;
    try {
      const row = await saveEssay(token, sent);
      setDraft((d) => ({ ...d, id: row.id, slug: row.slug, published_at: row.published_at }));
      if (latest.current === sent) setDirty(false);
      setMessage("");
      return row;
    } catch (error) {
      fail(error);
      return null;
    }
  };

  useEffect(() => {
    if (!dirty) return undefined;
    const timer = setTimeout(save, SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [draft, dirty]);

  const change = (field) => (value) => {
    setDraft({ ...draft, [field]: value });
    setDirty(true);
    setMessage("");
  };

  const publish = async () => {
    const row = dirty || !draft.id ? await save() : draft;
    if (!row) return;
    try {
      const published = await publishEssay(token, row.id);
      setDraft((d) => ({ ...d, published_at: published.published_at }));
    } catch (error) {
      fail(error);
    }
  };

  const unpublish = async () => {
    try {
      await unpublishEssay(token, draft.id);
      setDraft((d) => ({ ...d, published_at: null }));
    } catch (error) {
      fail(error);
    }
  };

  const done = async () => {
    if (dirty && !(await save())) return;
    router.dismissTo("/essays");
  };

  const status = message || (dirty ? "Unsaved changes" : draft.id ? "Saved" : "");

  return (
    <View style={styles.screen}>
      <View style={styles.bar}>
        <Button label="Done" onPress={done} />
        <Text style={type.small}>{status}</Text>
      </View>
      <TextInput
        accessibilityLabel="Title"
        placeholder="Title"
        placeholderTextColor={colors.muted}
        value={draft.title}
        onChangeText={change("title")}
        style={styles.title}
      />
      <View style={styles.slugRow}>
        <Text style={type.small}>devendram.com/essays/</Text>
        <TextInput
          accessibilityLabel="Slug"
          autoCapitalize="none"
          autoCorrect={false}
          value={draft.slug}
          onChangeText={change("slug")}
          style={styles.slug}
        />
      </View>
      <View style={styles.rule} />
      <TextInput
        accessibilityLabel="Text"
        placeholder="Text"
        placeholderTextColor={colors.muted}
        multiline
        textAlignVertical="top"
        value={draft.body}
        onChangeText={change("body")}
        style={styles.body}
      />
      <View style={styles.footer}>
        <Text style={type.small}>{statusLabel(draft)}</Text>
        <Button
          label={draft.published_at ? "Unpublish" : "Publish"}
          kind="outline"
          onPress={draft.published_at ? unpublish : publish}
        />
      </View>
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
  bar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  title: { ...type.title, minHeight: 44, padding: 0 },
  slugRow: { flexDirection: "row", alignItems: "center" },
  slug: { ...type.small, minHeight: 44, padding: 0, flex: 1 },
  rule: { borderTopWidth: 1, borderTopColor: colors.rule, marginBottom: 20 },
  body: { ...type.body, flex: 1, padding: 0 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.rule,
  },
});
