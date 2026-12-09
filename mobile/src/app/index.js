import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Linking, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useAuth } from "../auth";
import Header from "../components/Header";
import { dayLabel, groupByDay, todayOnly } from "../../../shared/days.js";
import { createShare, listBookmarks, removeBookmark, setPublic, shareUrl, stopShare } from "../gems";
import { FILTERS } from "../../../shared/filter.js";
import { colors, fonts, space, type } from "../theme";

const todayIf = (rows, on) => (on ? todayOnly(rows) : rows);

export default function Gems() {
  const { token, logout } = useAuth();
  const [rows, setRows] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [source, setSource] = useState("all");
  const [today, setToday] = useState(false);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState("");

  const fail = (e) => (e.message === "unauthorized" ? logout() : setError(true));

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setRows(await listBookmarks(token));
      setError(false);
    } catch (e) {
      fail(e);
    }
    setRefreshing(false);
    setLoaded(true);
  }, [token]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  const update = (id, patch) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const act = async (call, apply) => {
    setNotice("");
    try {
      const result = await call();
      if (result) {
        await apply(result);
        setError(false);
      } else {
        setError(true);
      }
    } catch (e) {
      fail(e);
    }
  };

  const togglePublic = (g) =>
    act(
      () => setPublic(token, g.id, !g.is_public),
      () => update(g.id, { is_public: !g.is_public }),
    );

  const toggleShare = (g) =>
    g.share_id
      ? act(
          () => stopShare(token, g.id),
          () => update(g.id, { share_id: null }),
        )
      : act(
          () => createShare(token, g.id),
          async (share) => {
            await Clipboard.setStringAsync(shareUrl(share.share_id));
            update(g.id, { share_id: share.share_id });
            setNotice("Link copied");
          },
        );

  const confirmDelete = (g) =>
    Alert.alert("Delete this gem?", g.title || g.url, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          act(
            () => removeBookmark(token, g.id),
            () => setRows((rs) => rs.filter((r) => r.id !== g.id)),
          ),
      },
    ]);

  const sections = useMemo(
    () =>
      groupByDay(todayIf(rows.filter((r) => source === "all" || r.source === source), today)).map(([day, data]) => ({
        title: dayLabel(day),
        data,
      })),
    [rows, source, today],
  );

  const publicCount = rows.filter((r) => r.is_public).length;

  const top = (
    <View>
      <Text style={styles.title}>Gems</Text>
      <Text style={styles.count}>{`${rows.length} saved · ${publicCount} public`}</Text>
      <View style={styles.filters}>
        {FILTERS.map(({ value, label }) => (
          <Pressable key={value} onPress={() => setSource(value)} accessibilityState={{ selected: source === value }}>
            <Text style={[styles.filter, source === value && styles.filterOn]}>{label}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setToday((t) => !t)} accessibilityState={{ selected: today }}>
          <Text style={[styles.filter, today && styles.filterOn]}>Today</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.muted}>Something went wrong. Try again.</Text> : null}
      {notice ? <Text style={styles.muted}>{notice}</Text> : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <Header current="gems" />
      <SectionList
        testID="list"
        sections={sections}
        keyExtractor={(g) => String(g.id)}
        ListHeaderComponent={top}
        ListEmptyComponent={loaded ? <Text style={styles.muted}>Nothing here yet.</Text> : null}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
        renderItem={({ item: g }) => (
          <View style={styles.item}>
            <Pressable onPress={() => Linking.openURL(g.url)}>
              <Text style={styles.link}>{g.title || g.url}</Text>
            </Pressable>
            <View style={styles.actions}>
              <Pressable onPress={() => togglePublic(g)}>
                <Text style={styles.action}>{g.is_public ? "Make private" : "Make public"}</Text>
              </Pressable>
              <Pressable onPress={() => toggleShare(g)}>
                <Text style={styles.action}>{g.share_id ? "Stop sharing" : "Share"}</Text>
              </Pressable>
              <Pressable onPress={() => confirmDelete(g)}>
                <Text style={[styles.action, styles.danger]}>Delete</Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: space.top,
    paddingHorizontal: space.gutter,
  },
  title: { ...type.title, color: colors.text, marginTop: 40, marginBottom: 6 },
  count: { ...type.small, fontSize: 15, color: colors.muted, marginBottom: 22 },
  filters: { flexDirection: "row", gap: 20, marginBottom: 26 },
  filter: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted },
  filterOn: { color: colors.text, textDecorationLine: "underline" },
  muted: { ...type.small, fontSize: 15, color: colors.muted, marginBottom: 12 },
  day: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: colors.muted,
    backgroundColor: colors.background,
    marginTop: 12,
    marginBottom: 8,
  },
  item: { marginBottom: 12 },
  link: { ...type.body, color: colors.text, textDecorationLine: "underline", textDecorationColor: colors.line },
  actions: { flexDirection: "row", gap: 16 },
  action: { ...type.small, color: colors.muted },
  danger: { color: colors.danger },
});
