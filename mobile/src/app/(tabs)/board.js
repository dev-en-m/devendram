import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Linking, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "../../auth";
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
} from "../../board";
import Button from "../../components/Button";
import Header from "../../components/Header";
import { colors, fonts, input, link, space, type } from "../../theme";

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

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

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
      style={input}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      value={form[name]}
      onChangeText={(text) => setForm((f) => ({ ...f, [name]: text }))}
    />
  );

  const renderCard = ({ item }) => {
    if (editing === item.id) {
      return (
        <View style={styles.card}>
          {field("title", "Title")}
          {field("note", "Note")}
          {field("tags", "Tags")}
          <View style={styles.actions}>
            <Button label="Save" onPress={save} />
            <Button label="Cancel" onPress={() => setEditing(null)} />
            <Button label="Delete" kind="danger" onPress={remove} />
          </View>
        </View>
      );
    }
    const prev = COLUMNS[col - 1];
    const next = COLUMNS[col + 1];
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        {item.note ? (
          <Text style={styles.note}>
            {splitLinks(item.note).map((part, i) =>
              part.url ? (
                <Text key={i} accessibilityRole="link" style={link} onPress={() => Linking.openURL(part.url)}>
                  {part.text}
                </Text>
              ) : (
                part.text
              )
            )}
          </Text>
        ) : null}
        {item.tags.length ? <Text style={type.small}>{tagsToText(item.tags)}</Text> : null}
        <View style={styles.actions}>
          <Button label="Edit" onPress={() => open(item)} />
          {prev ? <Button label={`Move to ${prev.name}`} onPress={() => move(item, prev)} /> : null}
          {next ? <Button label={`Move to ${next.name}`} onPress={() => move(item, next)} /> : null}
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
            <Header />
            <Text style={type.title}>Board</Text>
            <View style={styles.tabs}>
              {COLUMNS.map((column, i) => (
                <Button
                  key={column.id}
                  label={`${column.name} (${inCol(column.id).length})`}
                  onPress={() => setCol(i)}
                  selected={i === col}
                />
              ))}
            </View>
            <View style={styles.addRow}>
              <TextInput
                style={[input, styles.grow]}
                placeholder="New card"
                placeholderTextColor={colors.muted}
                value={title}
                onChangeText={setTitle}
              />
              <Button label="Add" kind="outline" onPress={add} />
            </View>
            {error ? <Text style={type.body}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={cards && !error ? <Text style={type.body}>Nothing here yet.</Text> : null}
        renderItem={renderCard}
        contentContainerStyle={styles.content}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: space.top, paddingHorizontal: space.gutter, paddingBottom: space.bottom },
  tabs: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, marginBottom: 12 },
  addRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  grow: { flex: 1 },
  card: {
    gap: 8,
    marginBottom: 12,
    paddingTop: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: 4,
    backgroundColor: colors.surface,
  },
  cardTitle: { fontFamily: fonts.serifBold, fontSize: 15, lineHeight: 20, color: colors.ink },
  note: { ...type.body, fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: "row", flexWrap: "wrap", columnGap: 16 },
});
