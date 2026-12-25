import { Alert, Linking } from "react-native";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { useAuth } from "../src/auth";
import { createShare, listBookmarks, removeBookmark, setPublic, stopShare } from "../src/gems";
import Gems from "../src/app/(tabs)/index";

jest.mock("expo-router", () => ({ useFocusEffect: (effect) => require("react").useEffect(effect, [effect]) }));
jest.mock("../src/api", () => ({ request: jest.fn() }));
jest.mock("../src/auth", () => ({ useAuth: jest.fn() }));
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn() }));
jest.mock("../src/gems", () => ({
  ...jest.requireActual("../src/gems"),
  listBookmarks: jest.fn(),
  setPublic: jest.fn(),
  removeBookmark: jest.fn(),
  createShare: jest.fn(),
  stopShare: jest.fn(),
}));

const logout = jest.fn();
const gem = (id, title, source, extra = {}) => ({
  id,
  url: `https://example.com/${id}`,
  title,
  source,
  is_public: false,
  created_at: "2026-12-01T10:00:00Z",
  share_id: null,
  ...extra,
});
const rows = () => [
  gem(1, "Alpha", "chrome", { is_public: true, created_at: "2026-12-02T10:00:00Z" }),
  gem(2, "Beta", "x", { share_id: "abc", share_expires_at: new Date(Date.now() + 2 * 86400000 - 60000).toISOString() }),
  gem(3, "Gamma", "chrome", { created_at: "2026-11-30T10:00:00Z" }),
];

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ token: "tok", ready: true, logout });
  listBookmarks.mockResolvedValue(rows());
});

const open = async () => {
  await render(<Gems />);
  await screen.findByText("Alpha");
};

test("shows header, title, counts, filters and groups by day", async () => {
  await open();
  expect(screen.getByText("Devendra Mulewa")).toBeTruthy();
  expect(screen.getByText("Gems")).toBeTruthy();
  expect(screen.getByText("3 saved · 1 public")).toBeTruthy();
  expect(screen.getByText("December 2, 2026")).toBeTruthy();
  expect(screen.getByText("December 1, 2026")).toBeTruthy();
  expect(screen.getByText("November 30, 2026")).toBeTruthy();
  expect(listBookmarks).toHaveBeenCalledWith("tok");
});

test("filters by source", async () => {
  await open();
  fireEvent.press(screen.getByText("X"));
  await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
  expect(screen.getByText("Beta")).toBeTruthy();
  fireEvent.press(screen.getByText("Chrome"));
  await waitFor(() => expect(screen.queryByText("Beta")).toBeNull());
  expect(screen.getByText("Alpha")).toBeTruthy();
  fireEvent.press(screen.getByText("All"));
  expect(await screen.findByText("Beta")).toBeTruthy();
});

test("shows the empty state", async () => {
  listBookmarks.mockResolvedValue([]);
  await render(<Gems />);
  expect(await screen.findByText("Nothing here yet.")).toBeTruthy();
  expect(screen.getByText("0 saved · 0 public")).toBeTruthy();
});

test("does not load without a token", async () => {
  useAuth.mockReturnValue({ token: null, ready: true, logout });
  await render(<Gems />);
  expect(listBookmarks).not.toHaveBeenCalled();
  expect(screen.queryByText("Nothing here yet.")).toBeNull();
});

test("logs out on 401", async () => {
  listBookmarks.mockRejectedValue(new Error("unauthorized"));
  await render(<Gems />);
  await waitFor(() => expect(logout).toHaveBeenCalled());
  expect(screen.queryByText("Something went wrong. Try again.")).toBeNull();
});

test("shows an error line on other failures", async () => {
  listBookmarks.mockRejectedValue(new Error("failed"));
  await render(<Gems />);
  expect(await screen.findByText("Something went wrong. Try again.")).toBeTruthy();
});

test("pull to refresh reloads and clears the error", async () => {
  listBookmarks.mockRejectedValueOnce(new Error("failed"));
  await render(<Gems />);
  await screen.findByText("Something went wrong. Try again.");
  await act(async () => {
    await screen.getByTestId("list").props.refreshControl.props.onRefresh();
  });
  expect(await screen.findByText("Alpha")).toBeTruthy();
  expect(screen.queryByText("Something went wrong. Try again.")).toBeNull();
});

test("opens the url when the title is pressed", async () => {
  const spy = jest.spyOn(Linking, "openURL").mockResolvedValue();
  await open();
  fireEvent.press(screen.getByText("Alpha"));
  expect(spy).toHaveBeenCalledWith("https://example.com/1");
});

test("falls back to the url when there is no title", async () => {
  listBookmarks.mockResolvedValue([gem(9, "", "x")]);
  await render(<Gems />);
  expect(await screen.findByText("https://example.com/9")).toBeTruthy();
  const spy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  fireEvent.press(screen.getByText("Delete"));
  expect(spy.mock.calls[0][1]).toBe("https://example.com/9");
});

test("make public and make private labels follow the state", async () => {
  await open();
  expect(screen.getAllByText("Make public")).toHaveLength(2);
  expect(screen.getAllByText("Make private")).toHaveLength(1);
});

test("makes a gem public", async () => {
  setPublic.mockResolvedValue(true);
  await open();
  fireEvent.press(screen.getAllByText("Make public")[0]);
  await waitFor(() => expect(screen.getByText("3 saved · 2 public")).toBeTruthy());
  expect(setPublic).toHaveBeenCalledWith("tok", 2, true);
});

test("shows an error when making public fails", async () => {
  setPublic.mockResolvedValue(false);
  await open();
  fireEvent.press(screen.getAllByText("Make public")[0]);
  expect(await screen.findByText("Something went wrong. Try again.")).toBeTruthy();
  expect(screen.getByText("3 saved · 1 public")).toBeTruthy();
});

test("shares a gem, copies the link and shows the notice", async () => {
  createShare.mockResolvedValue({ share_id: "zzz", share_expires_at: new Date(Date.now() + 7 * 86400000 - 60000).toISOString() });
  await open();
  expect(screen.getAllByText(/^Expires in/)).toHaveLength(1);
  expect(screen.getByText("Expires in 2 days")).toBeTruthy();
  fireEvent.press(screen.getAllByText("Share")[0]);
  expect(await screen.findByText("Link copied")).toBeTruthy();
  expect(screen.getByText("Expires in 7 days")).toBeTruthy();
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith("https://devendram.com/gems/zzz");
  expect(createShare).toHaveBeenCalledWith("tok", 1);
  expect(screen.queryAllByText("Share")).toHaveLength(1);
  expect(screen.getAllByText("Stop sharing")).toHaveLength(2);
});

test("shows an error when sharing fails", async () => {
  createShare.mockRejectedValue(new Error("failed"));
  await open();
  fireEvent.press(screen.getAllByText("Share")[0]);
  expect(await screen.findByText("Something went wrong. Try again.")).toBeTruthy();
  expect(screen.queryByText("Link copied")).toBeNull();
});

test("stops sharing", async () => {
  stopShare.mockResolvedValue(true);
  await open();
  fireEvent.press(screen.getByText("Stop sharing"));
  await waitFor(() => expect(screen.queryByText("Stop sharing")).toBeNull());
  expect(stopShare).toHaveBeenCalledWith("tok", 2);
});

test("deletes a gem after the user confirms", async () => {
  removeBookmark.mockResolvedValue(true);
  const spy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  await open();
  fireEvent.press(screen.getAllByText("Delete")[0]);
  expect(removeBookmark).not.toHaveBeenCalled();
  const buttons = spy.mock.calls[0][2];
  buttons.find((b) => b.text === "Delete").onPress();
  expect(removeBookmark).toHaveBeenCalledWith("tok", 1);
  await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
  expect(screen.getByText("2 saved · 0 public")).toBeTruthy();
});

test("keeps the gem when the user cancels", async () => {
  const spy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  await open();
  fireEvent.press(screen.getAllByText("Delete")[0]);
  expect(spy.mock.calls[0][2].find((b) => b.text === "Cancel").style).toBe("cancel");
  expect(screen.getByText("Alpha")).toBeTruthy();
});

test("Today shows only gems saved today, with the source filter", async () => {
  const now = new Date().toISOString();
  listBookmarks.mockResolvedValue([...rows(), gem(4, "Delta", "x", { created_at: now }), gem(5, "Echo", "chrome", { created_at: now })]);
  await render(<Gems />);
  await screen.findByText("Alpha");
  await fireEvent.press(screen.getByText("Today"));
  await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
  expect(screen.getByText("Delta")).toBeTruthy();
  expect(screen.getByText("Echo")).toBeTruthy();
  await fireEvent.press(screen.getByText("X"));
  await waitFor(() => expect(screen.queryByText("Echo")).toBeNull());
  expect(screen.getByText("Delta")).toBeTruthy();
  await fireEvent.press(screen.getByText("Today"));
  await fireEvent.press(screen.getByText("All"));
  expect(await screen.findByText("Alpha")).toBeTruthy();
});

test("Shared shows only gems with a share link, with the source filter", async () => {
  await open();
  await fireEvent.press(screen.getByText("Shared"));
  expect(screen.getByRole("button", { name: "Shared", selected: true })).toBeTruthy();
  expect(screen.getByText("Beta")).toBeTruthy();
  expect(screen.queryByText("Alpha")).toBeNull();
  expect(screen.queryByText("Gamma")).toBeNull();
  await fireEvent.press(screen.getByText("Chrome"));
  expect(screen.getByText("Nothing here yet.")).toBeTruthy();
  await fireEvent.press(screen.getByText("All"));
  await fireEvent.press(screen.getByText("Shared"));
  expect(screen.getByText("Alpha")).toBeTruthy();
});

test("a gem leaves the Shared list when sharing stops", async () => {
  stopShare.mockResolvedValue(true);
  await open();
  await fireEvent.press(screen.getByText("Shared"));
  await fireEvent.press(screen.getByText("Stop sharing"));
  await waitFor(() => expect(screen.queryByText("Beta")).toBeNull());
});
