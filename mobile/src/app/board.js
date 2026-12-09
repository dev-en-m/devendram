import { useCallback, useEffect, useState } from "react";
import { FlatList, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "../auth";
import {
  COLUMNS,
  createCard,
  deleteCard,
  describeError,
  listBoard,
  moveCard,
  splitLinks,
  tagsToText,
  textToTags,
  updateCard,
} from "../board";
import Header from "../components/Header";
import { colors, space, type } from "../theme";

export default function Board() {
  const { token, logout } = useAuth();
  const [cards, setCards] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [col, setCol] = useState(0);
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", note: "", tags: "" });

  const fail = useCallback(
    (e) => {
      if (e.message === "unauthorized") logout();
      setError(describeError(e));
    },
    [logout]
  );

  const load = useCallback(async () => {
    try {
      setCards(await listBoard(token));
      setError(null);
    } catch (e) {
      fail(e);
    }
  }, [token, fail]);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const run = async (action) => {
    try {
      await action();
      await load();
    } catch (e) {
      fail(e);
    }
  };

  const inCol = (id) => (cards ?? []).filter((card) => card.col === id);

  const add = () => {
    const value = title.trim();
    if (!value) return;
    setTitle("");
    run(() => createCard(token, { col: COLUMNS[col].id, title: value }));
  };

  const move = (card, target) => run(() => moveCard(token, card.id, target.id, inCol(target.id).length));

  const open = (card) => {
    setEditing(card.id);
    setForm({ title: card.title, note: card.note, tags: tagsToText(card.tags) });
  };

  const save = () => {
    const value = form.title.trim();
    if (!value) return;
    const id = editing;
    setEditing(null);
    run(() => updateCard(token, id, { title: value, note: form.note.trim(), tags: textToTags(form.tags) }));
  };

  const remove = () => {
    const id = editing;
    setEditing(null);
    run(() => deleteCard(token, id));
  };

  const field = (name, placeholder) => (
    <TextInput
      style={styles.input}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      value={form[name]}
      onChangeText={(text) => setForm((f) => ({ ...f, [name]: text }))}
    />
  );

  const action = (label, onPress, style = styles.action) => (
    <Pressable onPress={onPress}>
      <Text style={style}>{label}</Text>
    </Pressable>
  );

  const renderCard = ({ item }) => {
    if (editing === item.id) {
      return (
        <View style={styles.item}>
          {field("title", "Title")}
          {field("note", "Note")}
          {field("tags", "Tags")}
          <View style={styles.actions}>
            {action("Save", save)}
            {action("Cancel", () => setEditing(null))}
            {action("Delete", remove, styles.danger)}
          </View>
        </View>
      );
    }
    const prev = COLUMNS[col - 1];
    const next = COLUMNS[col + 1];
    return (
      <View style={styles.item}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        {item.note ? (
          <Text style={styles.small}>
            {splitLinks(item.note).map((part, i) =>
              part.url ? (
                <Text key={i} style={styles.link} onPress={() => Linking.openURL(part.url)}>
                  {part.text}
                </Text>
              ) : (
                part.text
              )
            )}
          </Text>
        ) : null}
        {item.tags.length ? <Text style={styles.small}>{tagsToText(item.tags)}</Text> : null}
        <View style={styles.actions}>
          {action("Edit", () => open(item))}
          {prev ? action(`Move to ${prev.name}`, () => move(item, prev)) : null}
          {next ? action(`Move to ${next.name}`, () => move(item, next)) : null}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        testID="board-list"
        data={inCol(COLUMNS[col].id)}
        keyExtractor={(card) => String(card.id)}
        refreshing={refreshing}
        onRefresh={refresh}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <Header current="board" />
            <Text style={styles.title}>Board</Text>
            <View style={styles.tabs}>
              {COLUMNS.map((column, i) => (
                <Pressable key={column.id} onPress={() => setCol(i)}>
                  <Text style={[styles.tab, { color: i === col ? colors.text : colors.muted }]}>
                    {`${column.name} (${inCol(column.id).length})`}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.addRow}>
              <TextInput
                style={[styles.input, styles.grow]}
                placeholder="New card"
                placeholderTextColor={colors.muted}
                value={title}
                onChangeText={setTitle}
              />
              {action("Add", add)}
            </View>
            {error ? <Text style={styles.muted}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={cards && !error ? <Text style={styles.muted}>Nothing here yet.</Text> : null}
        renderItem={renderCard}
        contentContainerStyle={styles.content}
      />
    </View>
  );
}

const underline = { textDecorationLine: "underline", textDecorationColor: colors.line };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: space.top, paddingHorizontal: space.gutter, paddingBottom: space.bottom },
  title: { ...type.title, color: colors.text, marginTop: 40, marginBottom: 22 },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 18, marginBottom: 18 },
  tab: type.small,
  addRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 22 },
  grow: { flex: 1 },
  input: { ...type.body, color: colors.text, borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 4 },
  muted: { ...type.body, color: colors.muted },
  item: { marginBottom: 22, borderBottomWidth: 1, borderBottomColor: colors.rule, paddingBottom: 12 },
  cardTitle: { ...type.body, color: colors.text },
  small: { ...type.small, color: colors.muted },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 18, marginTop: 6 },
  action: { ...type.small, color: colors.text, ...underline },
  link: { color: colors.text, ...underline },
  danger: { ...type.small, color: colors.danger, ...underline },
});
