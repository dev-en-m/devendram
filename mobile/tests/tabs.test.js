import { render, screen } from "@testing-library/react-native";
import TabsLayout from "../src/app/(tabs)/_layout";
import { colors } from "../src/theme";

let mockOptions;
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ bottom: 24 }) }));
jest.mock("@expo/vector-icons/Feather", () => {
  const { Text } = require("react-native");
  return { __esModule: true, default: ({ name, color }) => <Text style={{ color }}>{`icon-${name}`}</Text> };
});
jest.mock("expo-router", () => {
  const { Text, View } = require("react-native");
  const Tabs = ({ children, screenOptions }) => {
    mockOptions = screenOptions;
    return <View>{children}</View>;
  };
  Tabs.Screen = ({ name, options }) => (
    <View>
      <Text>{`${name}:${options.title}`}</Text>
      {options.tabBarIcon({ color: "red" })}
    </View>
  );
  return { Tabs };
});

test("the bottom bar has a button with an icon for Gems, Essays, Books, and Board", async () => {
  await render(<TabsLayout />);
  expect(screen.getAllByText(/:/).map((node) => node.props.children)).toEqual(["index:Gems", "essays:Essays", "books:Books", "board:Board"]);
  expect(screen.getAllByText(/^icon-/)).toHaveLength(4);
  expect(screen.getByText("icon-bookmark")).toHaveStyle({ color: "red" });
});

test("the current button is green and the bar stays above the system buttons", async () => {
  await render(<TabsLayout />);
  expect(mockOptions).toMatchObject({
    headerShown: false,
    tabBarActiveTintColor: colors.link,
    tabBarInactiveTintColor: colors.muted,
    tabBarHideOnKeyboard: true,
    tabBarStyle: { height: 84 },
  });
});
