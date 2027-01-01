import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import Write from "../src/app/write";
import { getEssay, publishEssay, saveEssay, unpublishEssay } from "../src/essays";
import { useAuth } from "../src/auth";

let mockParams = {};
const mockDismissTo = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ dismissTo: mockDismissTo }),
  useLocalSearchParams: () => mockParams,
}));
jest.mock("../src/auth", () => ({ useAuth: jest.fn() }));
jest.mock("../src/api", () => ({ request: jest.fn() }));
jest.mock("../src/essays", () => ({
  ...jest.requireActual("../src/essays"),
  getEssay: jest.fn(),
  saveEssay: jest.fn(),
  publishEssay: jest.fn(),
  unpublishEssay: jest.fn(),
}));

const logout = jest.fn();
const saved = { id: 5, title: "Hello", body: "Text", slug: "hello", published_at: null };

const type = (label, value) => fireEvent.changeText(screen.getByLabelText(label), value);
const press = (label) => fireEvent.press(screen.getByText(label));
const wait = (ms) => act(async () => jest.advanceTimersByTime(ms));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockParams = {};
  useAuth.mockReturnValue({ token: "t", logout });
});

afterEach(() => jest.useRealTimers());

test("starts a blank draft for a new essay", async () => {
  await render(<Write />);
  expect(screen.getByLabelText("Title").props.value).toBe("");
  expect(screen.getByText("Draft")).toBeTruthy();
  expect(screen.getByText("Publish")).toBeTruthy();
  expect(screen.getByText("devendram.com/essays/")).toBeTruthy();
  expect(getEssay).not.toHaveBeenCalled();
});

test("loads an existing essay", async () => {
  mockParams = { id: "5" };
  getEssay.mockResolvedValue({ ...saved, published_at: "2026-11-05T00:00:00Z" });
  await render(<Write />);
  expect(await screen.findByDisplayValue("Hello")).toBeTruthy();
  expect(screen.getByLabelText("Text").props.value).toBe("Text");
  expect(screen.getByLabelText("Slug").props.value).toBe("hello");
  expect(screen.getByText("Published November 2026")).toBeTruthy();
  expect(screen.getByText("Unpublish")).toBeTruthy();
  expect(getEssay).toHaveBeenCalledWith("t", "5");
});

test("shows an error when the essay does not load", async () => {
  mockParams = { id: "5" };
  getEssay.mockRejectedValue(new Error("not found"));
  await render(<Write />);
  expect(await screen.findByText("That essay no longer exists.")).toBeTruthy();
});

test("saves by itself after typing stops", async () => {
  saveEssay.mockResolvedValue(saved);
  await render(<Write />);
  await type("Title", "Hello");
  expect(screen.getByText("Unsaved changes")).toBeTruthy();
  await wait(1400);
  expect(saveEssay).not.toHaveBeenCalled();
  await wait(200);
  expect(saveEssay).toHaveBeenCalledWith("t", { id: null, title: "Hello", body: "", slug: "", published_at: null });
  expect(await screen.findByText("Saved")).toBeTruthy();
  expect(screen.getByLabelText("Slug").props.value).toBe("hello");
});

test("keeps the text typed while a save is in flight", async () => {
  let finish;
  saveEssay.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  saveEssay.mockResolvedValue({ ...saved, body: "Text more" });
  await render(<Write />);
  await type("Title", "Hello");
  await wait(1500);
  await type("Text", "Text more");
  await act(async () => finish(saved));
  expect(screen.getByLabelText("Text").props.value).toBe("Text more");
  expect(screen.getByText("Unsaved changes")).toBeTruthy();
  await wait(1500);
  expect(saveEssay).toHaveBeenCalledTimes(2);
  expect(await screen.findByText("Saved")).toBeTruthy();
});

test("asks for a title before it saves", async () => {
  await render(<Write />);
  await type("Text", "Only text");
  await wait(1500);
  expect(saveEssay).not.toHaveBeenCalled();
  expect(screen.getByText("Add a title to save.")).toBeTruthy();
});

test("shows the slug error", async () => {
  saveEssay.mockRejectedValue(new Error("slug taken"));
  await render(<Write />);
  await type("Title", "Hello");
  await wait(1500);
  expect(await screen.findByText("That slug is taken.")).toBeTruthy();
  expect(logout).not.toHaveBeenCalled();
});

test("logs out on 401", async () => {
  saveEssay.mockRejectedValue(new Error("unauthorized"));
  await render(<Write />);
  await type("Title", "Hello");
  await wait(1500);
  await waitFor(() => expect(logout).toHaveBeenCalled());
});

test("saves a new essay, then publishes it", async () => {
  saveEssay.mockResolvedValue(saved);
  publishEssay.mockResolvedValue({ ...saved, published_at: "2026-12-02T00:00:00Z" });
  await render(<Write />);
  await type("Title", "Hello");
  await press("Publish");
  expect(saveEssay).toHaveBeenCalledTimes(1);
  expect(publishEssay).toHaveBeenCalledWith("t", 5);
  expect(await screen.findByText("Published December 2026")).toBeTruthy();
  expect(screen.getByText("Unpublish")).toBeTruthy();
});

test("publishes a saved essay without saving again", async () => {
  mockParams = { id: "5" };
  getEssay.mockResolvedValue(saved);
  publishEssay.mockResolvedValue({ ...saved, published_at: "2026-12-02T00:00:00Z" });
  await render(<Write />);
  await screen.findByDisplayValue("Hello");
  await press("Publish");
  expect(saveEssay).not.toHaveBeenCalled();
  expect(publishEssay).toHaveBeenCalledWith("t", 5);
});

test("does not publish when the save fails", async () => {
  await render(<Write />);
  await press("Publish");
  expect(publishEssay).not.toHaveBeenCalled();
  expect(screen.getByText("Add a title to save.")).toBeTruthy();
});

test("shows an error when the text is empty", async () => {
  mockParams = { id: "5" };
  getEssay.mockResolvedValue({ ...saved, body: "" });
  publishEssay.mockRejectedValue(new Error("empty"));
  await render(<Write />);
  await screen.findByDisplayValue("Hello");
  await press("Publish");
  expect(await screen.findByText("Write some text first.")).toBeTruthy();
});

test("unpublishes", async () => {
  mockParams = { id: "5" };
  getEssay.mockResolvedValue({ ...saved, published_at: "2026-11-05T00:00:00Z" });
  unpublishEssay.mockResolvedValue(saved);
  await render(<Write />);
  await screen.findByDisplayValue("Hello");
  await press("Unpublish");
  expect(unpublishEssay).toHaveBeenCalledWith("t", 5);
  expect(await screen.findByText("Publish")).toBeTruthy();
  expect(screen.getByText("Draft")).toBeTruthy();
});

test("Done leaves at once when nothing changed", async () => {
  await render(<Write />);
  await press("Done");
  expect(saveEssay).not.toHaveBeenCalled();
  expect(mockDismissTo).toHaveBeenCalledWith("/essays");
});

test("Done saves first, then leaves", async () => {
  saveEssay.mockResolvedValue(saved);
  await render(<Write />);
  await type("Title", "Hello");
  await press("Done");
  expect(saveEssay).toHaveBeenCalledTimes(1);
  expect(mockDismissTo).toHaveBeenCalledWith("/essays");
});

test("Done stays when the save fails", async () => {
  await render(<Write />);
  await type("Text", "Only text");
  await press("Done");
  expect(mockDismissTo).not.toHaveBeenCalled();
  expect(screen.getByText("Add a title to save.")).toBeTruthy();
});

test("shows an error when unpublish fails", async () => {
  mockParams = { id: "5" };
  getEssay.mockResolvedValue({ ...saved, published_at: "2026-11-05T00:00:00Z" });
  unpublishEssay.mockRejectedValue(new Error("not found"));
  await render(<Write />);
  await screen.findByDisplayValue("Hello");
  await press("Unpublish");
  expect(await screen.findByText("That essay no longer exists.")).toBeTruthy();
  expect(screen.getByText("Unpublish")).toBeTruthy();
});
