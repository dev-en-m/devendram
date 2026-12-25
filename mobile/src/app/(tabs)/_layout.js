import Feather from "@expo/vector-icons/Feather";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts } from "../../theme";

const BAR_HEIGHT = 60;
const tabs = [
  { name: "index", title: "Gems", icon: "bookmark" },
  { name: "essays", title: "Essays", icon: "file-text" },
  { name: "books", title: "Books", icon: "book" },
  { name: "board", title: "Board", icon: "columns" },
];

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.link,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        tabBarItemStyle: { paddingVertical: 6 },
        tabBarStyle: {
          height: BAR_HEIGHT + bottom,
          backgroundColor: colors.background,
          borderTopColor: colors.rule,
          elevation: 0,
        },
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title, tabBarIcon: ({ color }) => <Feather name={icon} size={20} color={color} /> }}
        />
      ))}
    </Tabs>
  );
}
