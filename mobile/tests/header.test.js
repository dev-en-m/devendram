import { render, screen } from "@testing-library/react-native";
import Header from "../src/components/Header";
import { colors } from "../src/theme";

jest.mock("expo-router", () => {
  const { Text } = require("react-native");
  return { Link: ({ href, style, children }) => <Text accessibilityLabel={href} style={style}>{children}</Text> };
});

const colorOf = (node) => [node.props.style].flat(Infinity).find((s) => s && s.color)?.color;

test("shows the brand and both links", async () => {
  await render(<Header current="gems" />);
  expect(screen.getByText("Devendra")).toBeTruthy();
  expect(screen.getByLabelText("/")).toBeTruthy();
  expect(screen.getByLabelText("/essays")).toBeTruthy();
  expect(screen.getByLabelText("/board")).toBeTruthy();
});

test("marks board as current", async () => {
  await render(<Header current="board" />);
  expect(colorOf(screen.getByText("Gems"))).toBe(colors.muted);
  expect(colorOf(screen.getByText("Board"))).toBe(colors.text);
});

test("marks gems as current", async () => {
  await render(<Header current="gems" />);
  expect(colorOf(screen.getByText("Gems"))).toBe(colors.text);
  expect(colorOf(screen.getByText("Essays"))).toBe(colors.muted);
});

test("marks essays as current", async () => {
  await render(<Header current="essays" />);
  expect(colorOf(screen.getByText("Gems"))).toBe(colors.muted);
  expect(colorOf(screen.getByText("Essays"))).toBe(colors.text);
});
