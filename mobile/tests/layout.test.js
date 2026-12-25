import { render, screen } from "@testing-library/react-native";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { useSegments } from "expo-router";
import Layout from "../src/app/_layout";
import { useAuth } from "../src/auth";
import { fonts } from "../src/theme";
import { applyUpdate } from "../src/updates";

jest.mock("expo-font", () => ({ useFonts: jest.fn() }));

jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: jest.fn(),
}));

jest.mock("expo-router", () => {
  const { Text } = require("react-native");
  return {
    Stack: () => <Text>stack</Text>,
    Redirect: ({ href }) => <Text>redirect {href}</Text>,
    useSegments: jest.fn(),
  };
});

jest.mock("../src/auth", () => ({
  AuthProvider: ({ children }) => children,
  useAuth: jest.fn(),
}));

jest.mock("../src/updates", () => ({ applyUpdate: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  useSegments.mockReturnValue([]);
  useAuth.mockReturnValue({ ready: true, token: "t" });
});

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
  expect(Object.keys(useFonts.mock.calls[0][0]).sort()).toEqual(Object.values(fonts).sort());
  expect(screen.queryByText(/redirect/)).toBeNull();
  expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
});

test("renders the stack when the font load fails", async () => {
  useFonts.mockReturnValue([false, new Error("fail")]);
  await render(<Layout />);
  expect(screen.getByText("stack")).toBeTruthy();
  expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
});

test("redirects to login when there is no token", async () => {
  useFonts.mockReturnValue([true, null]);
  useAuth.mockReturnValue({ ready: true, token: null });
  await render(<Layout />);
  expect(screen.getByText("redirect /login")).toBeTruthy();
});

test("does not redirect to login when already on login", async () => {
  useFonts.mockReturnValue([true, null]);
  useAuth.mockReturnValue({ ready: true, token: null });
  useSegments.mockReturnValue(["login"]);
  await render(<Layout />);
  expect(screen.queryByText(/redirect/)).toBeNull();
});

test("does not redirect while the token is loading", async () => {
  useFonts.mockReturnValue([true, null]);
  useAuth.mockReturnValue({ ready: false, token: null });
  await render(<Layout />);
  expect(screen.queryByText(/redirect/)).toBeNull();
});

test("redirects home when a token exists on login", async () => {
  useFonts.mockReturnValue([true, null]);
  useSegments.mockReturnValue(["login"]);
  await render(<Layout />);
  expect(screen.getByText("redirect /")).toBeTruthy();
});

test("checks for an update on start", async () => {
  useFonts.mockReturnValue([true, null]);
  await render(<Layout />);
  expect(applyUpdate).toHaveBeenCalledTimes(1);
});
