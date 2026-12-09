import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "../auth";
import { describeError, statusLabel } from "../../../shared/essays.js";
import { getEssay, publishEssay, saveEssay, unpublishEssay } from "../essays";
import { colors, fonts, space, type } from "../theme";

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
    router.replace("/essays");
  };

  const status = message || (dirty ? "Unsaved changes" : draft.id ? "Saved" : "");

  return (
    <View style={styles.screen}>
      <View style={styles.bar}>
        <Pressable onPress={done}>
          <Text style={styles.done}>Done</Text>
        </Pressable>
        <Text style={styles.small}>{status}</Text>
      </View>
      <TextInput
        accessibilityLabel="Title"
        value={draft.title}
        onChangeText={change("title")}
        style={styles.title}
      />
      <View style={styles.slugRow}>
        <Text style={styles.small}>devendram.com/essays/</Text>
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
        multiline
        textAlignVertical="top"
        value={draft.body}
        onChangeText={change("body")}
        style={styles.body}
      />
      <View style={styles.footer}>
        <Text style={styles.footerStatus}>{statusLabel(draft)}</Text>
        <Pressable onPress={draft.published_at ? unpublish : publish}>
          <Text style={styles.action}>{draft.published_at ? "Unpublish" : "Publish"}</Text>
        </Pressable>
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
  bar: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  done: { ...type.small, fontSize: 15, color: colors.muted },
  small: { ...type.small, color: colors.muted },
  title: { ...type.title, color: colors.text, marginTop: 36, marginBottom: 8, padding: 0 },
  slugRow: { flexDirection: "row", alignItems: "baseline" },
  slug: { ...type.small, color: colors.muted, padding: 0, flex: 1 },
  rule: { borderTopWidth: 1, borderTopColor: colors.rule, marginVertical: 20 },
  body: { ...type.body, color: colors.text, flex: 1, padding: 0 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.rule,
  },
  footerStatus: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted },
  action: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    textDecorationLine: "underline",
    textDecorationColor: colors.line,
  },
});
