import { Link, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../../auth";
import Header from "../../components/Header";
import { describeError, statusLabel } from "../../../../shared/essays.js";
import { listEssays } from "../../essays";
import { colors, link, row, space, type } from "../../theme";

export default function Essays() {
  const { token, logout } = useAuth();
  const [essays, setEssays] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setEssays(await listEssays(token));
      setError(null);
    } catch (e) {
      if (e.message === "unauthorized") logout();
      setError(describeError(e));
    }
  }, [token, logout]);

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

  return (
    <View style={styles.screen}>
      <FlatList
        testID="essays-list"
        data={essays ?? []}
        keyExtractor={(essay) => String(essay.id)}
        refreshing={refreshing}
        onRefresh={refresh}
        ListHeaderComponent={
          <View>
            <Header />
            <View style={styles.titleRow}>
              <Text style={type.title}>Essays</Text>
              <Link href="/write" style={styles.write}>
                Write
              </Link>
            </View>
            {error ? <Text style={type.body}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={essays && !error ? <Text style={type.body}>Nothing here yet.</Text> : null}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Link href={`/essays/${item.id}`} style={styles.link}>
              {item.title}
            </Link>
            <Text style={type.small}>{statusLabel(item)}</Text>
          </View>
        )}
        ListFooterComponent={<Text style={styles.footer}>Plain text. Drafts are visible only to you.</Text>}
        contentContainerStyle={styles.content}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: space.top, paddingHorizontal: space.gutter, paddingBottom: space.bottom },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: -9, marginBottom: 12 },
  write: { ...type.small, ...link, paddingVertical: 12, paddingLeft: 16 },
  item: row,
  link: { ...type.body, ...link },
  footer: { ...type.small, marginTop: 32 },
});
