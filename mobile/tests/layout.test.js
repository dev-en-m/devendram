import { render, screen } from "@testing-library/react-native";
import { useFonts } from "@expo-google-fonts/figtree";
import * as SplashScreen from "expo-splash-screen";
import Layout from "../src/app/_layout";

jest.mock("@expo-google-fonts/figtree", () => ({
  useFonts: jest.fn(),
  Figtree_400Regular: "Figtree_400Regular",
  Figtree_600SemiBold: "Figtree_600SemiBold",
}));

jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: jest.fn(),
}));

jest.mock("expo-router", () => {
  const { Text } = require("react-native");
  return { Stack: () => <Text>stack</Text> };
});

beforeEach(() => jest.clearAllMocks());

test("renders nothing and keeps the splash screen until fonts load", async () => {
  useFonts.mockReturnValue([false, null]);
  await render(<Layout />);
  expect(screen.queryByText("stack")).toBeNull();
  expect(SplashScreen.hideAsync).not.toHaveBeenCalled();
});

test("renders the stack and hides the splash screen when fonts load", async () => {
  useFonts.mockReturnValue([true, null]);
  await render(<Layout />);
  expect(screen.getByText("stack")).toBeTruthy();
  expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
});

test("renders the stack when the font load fails", async () => {
  useFonts.mockReturnValue([false, new Error("fail")]);
  await render(<Layout />);
  expect(screen.getByText("stack")).toBeTruthy();
  expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
});
