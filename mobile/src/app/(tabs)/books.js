import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, AppState, FlatList, Image, Linking, StyleSheet, Text, TextInput, View } from "react-native";
import { bookMessages } from "../../../../shared/books.js";
import { describeError, statusLabel } from "../../../../shared/essays.js";
import { useAuth } from "../../auth";
import { coverUrl, deleteBook, listBooks, publishBook, saveBook, unpublishBook } from "../../books";
import Button from "../../components/Button";
import Header from "../../components/Header";
import { colors, fonts, input, row, space, type } from "../../theme";

const UPLOAD_PAGE = "https://devendram.com/upload.html";

export default function Books() {
  const { token, logout } = useAuth();
  const [books, setBooks] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [draft, setDraft] = useState(null);

  const run = useCallback(
    async (action, id) => {
      try {
        await action?.();
        setBooks(await listBooks(token));
        setError(null);
      } catch (e) {
        if (e.message === "unauthorized") logout();
        setError({ id, text: describeError(e, bookMessages) });
      }
    },
    [token, logout]
  );

  useFocusEffect(
    useCallback(() => {
      if (!token) return undefined;
      run();
      const listener = AppState.addEventListener("change", (state) => {
        if (state === "active") run();
      });
      return () => listener.remove();
    }, [token, run])
  );

  const refresh = async () => {
    setRefreshing(true);
    await run();
    setRefreshing(false);
  };

  const save = () =>
    run(async () => {
      await saveBook(token, draft.id, { title: draft.title.trim(), summary: draft.summary.trim() });
      setDraft(null);
    }, draft.id);

  const confirmDelete = (book) =>
    Alert.alert("Delete this book?", book.title, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => run(() => deleteBook(token, book.id), book.id) },
    ]);

  const problem = (id) => (error && error.id === id ? <Text style={styles.error}>{error.text}</Text> : null);

  const field = (name, label, props) => (
    <View>
      <Text style={type.small}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={draft[name]}
        onChangeText={(text) => setDraft((d) => ({ ...d, [name]: text }))}
        style={input}
        {...props}
      />
    </View>
  );

  const renderBook = ({ item: book }) => {
    if (draft?.id === book.id) {
      return (
        <View style={styles.form}>
          {field("title", "Title", { maxLength: 200 })}
          {field("summary", "Summary", { maxLength: 500, multiline: true })}
          <View style={styles.actions}>
            <Button label="Save" onPress={save} />
            <Button label="Cancel" onPress={() => setDraft(null)} />
          </View>
          {problem(book.id)}
        </View>
      );
    }
    const cover = coverUrl(book);
    return (
      <View testID={`book-${book.id}`} style={styles.item}>
        {cover ? (
          <Image testID="cover" source={{ uri: cover }} style={styles.cover} accessible={false} />
        ) : null}
        <View style={styles.text}>
          <Text style={styles.name}>{book.title}</Text>
          {book.summary ? <Text style={styles.summary}>{book.summary}</Text> : null}
          <Text style={type.small}>{`${statusLabel(book)} · ${book.has_pdf ? `${book.pages} pages` : "No PDF"}`}</Text>
          <View style={styles.actions}>
            <Button label="Edit" onPress={() => setDraft(book)} />
            {book.published_at ? (
              <Button label="Unpublish" onPress={() => run(() => unpublishBook(token, book.id), book.id)} />
            ) : (
              <Button label="Publish" onPress={() => run(() => publishBook(token, book.id), book.id)} />
            )}
            <Button label="Delete" kind="danger" onPress={() => confirmDelete(book)} />
          </View>
          {problem(book.id)}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        testID="books-list"
        data={books ?? []}
        keyExtractor={(book) => String(book.id)}
        refreshing={refreshing}
        onRefresh={refresh}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.top}>
            <Header />
            <Text style={type.title}>Books</Text>
            <Text style={styles.hint}>Add a book on the website, where you select the PDF.</Text>
            <Button label="Add a book" kind="outline" onPress={() => Linking.openURL(UPLOAD_PAGE)} />
            {problem()}
          </View>
        }
        ListEmptyComponent={books && !error ? <Text style={type.body}>Nothing here yet.</Text> : null}
        renderItem={renderBook}
        contentContainerStyle={styles.content}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: space.top, paddingHorizontal: space.gutter, paddingBottom: space.bottom },
  top: { marginBottom: 20 },
  hint: { ...type.small, marginTop: 4, marginBottom: 12 },
  error: { ...type.small, color: colors.danger, paddingVertical: 12 },
  item: { ...row, flexDirection: "row", gap: 16, paddingBottom: 0 },
  form: { ...row, gap: 12, paddingBottom: 0 },
  cover: { alignSelf: "flex-start", marginBottom: 12, width: 72, aspectRatio: 5 / 8, borderWidth: 1, borderColor: colors.rule, borderRadius: 4 },
  text: { flex: 1, gap: 4 },
  name: { ...type.title, fontFamily: fonts.bold, lineHeight: 24 },
  summary: { ...type.body, lineHeight: 24 },
  actions: { flexDirection: "row", flexWrap: "wrap", columnGap: 16 },
});
