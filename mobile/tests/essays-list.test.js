import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import Essays from "../src/app/essays/index";
import { listEssays } from "../src/essays";
import { useAuth } from "../src/auth";

jest.mock("expo-router", () => {
  const { Text } = require("react-native");
  return { Link: ({ children, href }) => <Text accessibilityHint={JSON.stringify(href)}>{children}</Text> };
});
jest.mock("../src/auth", () => ({ useAuth: jest.fn() }), { virtual: true });
jest.mock("../src/api", () => ({ request: jest.fn() }), { virtual: true });
jest.mock(
  "../src/components/Header",
  () => {
    const { Text } = require("react-native");
    return { __esModule: true, default: ({ current }) => <Text>header-{current}</Text> };
  },
  { virtual: true }
);
jest.mock("../src/essays", () => ({ ...jest.requireActual("../src/essays"), listEssays: jest.fn() }));

const logout = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ token: "t", logout });
});

test("lists essays with status lines", async () => {
  listEssays.mockResolvedValue([
    { id: 1, title: "One", published_at: null },
    { id: 2, title: "Two", published_at: "2026-11-05T00:00:00Z" },
  ]);
  await render(<Essays />);
  expect(await screen.findByText("One")).toBeTruthy();
  expect(screen.getByText("Draft")).toBeTruthy();
  expect(screen.getByText("Published November 2026")).toBeTruthy();
  expect(screen.getByText("header-essays")).toBeTruthy();
  expect(screen.getByText("Write").props.accessibilityHint).toContain("/write");
  expect(screen.getByText("Plain text. Drafts are visible only to you.")).toBeTruthy();
  expect(listEssays).toHaveBeenCalledWith("t");
});

test("shows the empty state", async () => {
  listEssays.mockResolvedValue([]);
  await render(<Essays />);
  expect(await screen.findByText("Nothing here yet.")).toBeTruthy();
});

test("shows an error", async () => {
  listEssays.mockRejectedValue(new Error("failed"));
  await render(<Essays />);
  expect(await screen.findByText("Something went wrong. Try again.")).toBeTruthy();
  expect(logout).not.toHaveBeenCalled();
});

test("logs out on 401", async () => {
  listEssays.mockRejectedValue(new Error("unauthorized"));
  await render(<Essays />);
  await waitFor(() => expect(logout).toHaveBeenCalled());
});

test("pull to refresh reloads", async () => {
  listEssays.mockResolvedValue([]);
  await render(<Essays />);
  await screen.findByText("Nothing here yet.");
  listEssays.mockResolvedValue([{ id: 3, title: "Three", published_at: null }]);
  await fireEvent(screen.getByTestId("essays-list"), "refresh");
  expect(await screen.findByText("Three")).toBeTruthy();
});
