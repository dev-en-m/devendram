import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Alert, Linking, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useAuth } from "../../auth";
import Button from "../../components/Button";
import Header from "../../components/Header";
import { dayLabel, groupByDay, todayOnly } from "../../../../shared/days.js";
import { createShare, listBookmarks, removeBookmark, setPublic, shareUrl, stopShare } from "../../gems";
import { FILTERS } from "../../../../shared/filter.js";
import { expiryLabel } from "../../../../shared/share.js";
import { colors, fonts, link, row, space, type } from "../../theme";

const todayIf = (rows, on) => (on ? todayOnly(rows) : rows);

export default function Gems() {
  const { token, logout } = useAuth();
  const [rows, setRows] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [source, setSource] = useState("all");
  const [today, setToday] = useState(false);
  const [shared, setShared] = useState(false);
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

  useFocusEffect(
    useCallback(() => {
      if (token) load();
    }, [token, load])
  );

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
          () => update(g.id, { share_id: null, share_expires_at: null }),
        )
      : act(
          () => createShare(token, g.id),
          async (share) => {
            await Clipboard.setStringAsync(shareUrl(share.share_id));
            update(g.id, { share_id: share.share_id, share_expires_at: share.share_expires_at });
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
      groupByDay(
        todayIf(
          rows.filter((r) => (source === "all" || r.source === source) && (!shared || r.share_id)),
          today,
        ),
      ).map(([day, data]) => ({
        title: dayLabel(day),
        data,
      })),
    [rows, source, today, shared],
  );

  const publicCount = rows.filter((r) => r.is_public).length;

  const top = (
    <View>
      <Header />
      <Text style={type.title}>Gems</Text>
      <Text style={styles.count}>{`${rows.length} saved · ${publicCount} public`}</Text>
      <View style={styles.filters}>
        {FILTERS.map(({ value, label }) => (
          <Button key={value} label={label} onPress={() => setSource(value)} selected={source === value} />
        ))}
        <Button label="Today" onPress={() => setToday((t) => !t)} selected={today} />
        <Button label="Shared" onPress={() => setShared((s) => !s)} selected={shared} />
      </View>
      {error ? <Text style={styles.notice}>Something went wrong. Try again.</Text> : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <SectionList
        testID="list"
        contentContainerStyle={styles.content}
        sections={sections}
        keyExtractor={(g) => String(g.id)}
        ListHeaderComponent={top}
        ListEmptyComponent={loaded ? <Text style={styles.notice}>Nothing here yet.</Text> : null}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
        renderItem={({ item: g }) => (
          <View style={styles.item}>
            <Pressable accessibilityRole="link" onPress={() => Linking.openURL(g.url)}>
              <Text style={styles.link}>{g.title || g.url}</Text>
            </Pressable>
            <View style={styles.actions}>
              <Button label={g.is_public ? "Make private" : "Make public"} onPress={() => togglePublic(g)} />
              <Button label={g.share_id ? "Stop sharing" : "Share"} onPress={() => toggleShare(g)} />
              {g.share_id ? <Text style={styles.expiry}>{expiryLabel(g.share_expires_at)}</Text> : null}
              <Button label="Delete" kind="danger" onPress={() => confirmDelete(g)} />
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingTop: space.top },
  content: { paddingHorizontal: space.gutter, paddingBottom: space.bottom },
  count: { ...type.small, marginTop: 4 },
  filters: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, marginBottom: 12 },
  notice: { ...type.small, marginBottom: 12 },
  day: {
    ...type.small,
    fontFamily: fonts.medium,
    backgroundColor: colors.background,
    paddingTop: 12,
    paddingBottom: 8,
  },
  item: { ...row, paddingBottom: 0 },
  link: { ...type.body, ...link },
  expiry: { ...type.small, alignSelf: "center" },
  actions: { flexDirection: "row", flexWrap: "wrap", columnGap: 16 },
});
