import { Alert, AppState, Linking } from "react-native";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import Books from "../src/app/(tabs)/books";
import { deleteBook, listBooks, publishBook, saveBook, unpublishBook } from "../src/books";
import { useAuth } from "../src/auth";

jest.mock("expo-router", () => ({ useFocusEffect: (effect) => require("react").useEffect(effect, [effect]) }));
jest.mock("../src/auth", () => ({ useAuth: jest.fn() }));
jest.mock("../src/api", () => ({ request: jest.fn(), base: () => "https://api.test" }));
jest.mock("../src/books", () => ({
  ...jest.requireActual("../src/books"),
  listBooks: jest.fn(),
  saveBook: jest.fn(),
  publishBook: jest.fn(),
  unpublishBook: jest.fn(),
  deleteBook: jest.fn(),
}));

const logout = jest.fn();
const remove = jest.fn();
let changeState;
const live = {
  id: 1, slug: "live", title: "Live book", summary: "About memory.", pages: 33, has_pdf: true,
  published_at: "2026-12-05T00:00:00Z", updated_at: "2026-12-05T00:00:00Z",
};
const draft = {
  id: 2, slug: "draft", title: "Draft book", summary: "", pages: null, has_pdf: false,
  published_at: null, updated_at: "2026-12-05T00:00:00Z",
};

beforeEach(() => {
  jest.resetAllMocks();
  useAuth.mockReturnValue({ token: "t", logout });
  jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  jest.spyOn(AppState, "addEventListener").mockImplementation((_name, listener) => {
    changeState = listener;
    return { remove };
  });
});

const open = async (...books) => {
  listBooks.mockResolvedValue(books);
  await render(<Books />);
  await screen.findByText(books[0].title);
};

test("shows published books with a cover, and drafts", async () => {
  await open(live, draft);
  expect(screen.getByText("Devendra Mulewa")).toBeTruthy();
  expect(screen.getByText("About memory.")).toBeTruthy();
  expect(screen.getByText("Published December 2026 · 33 pages")).toBeTruthy();
  expect(screen.getByText("Draft · No PDF")).toBeTruthy();
  expect(screen.getAllByTestId("cover", { includeHiddenElements: true })).toHaveLength(1);
  expect(listBooks).toHaveBeenCalledWith("t");
});

test("Add a book opens the upload page of the website", async () => {
  await open(live);
  await fireEvent.press(screen.getByText("Add a book"));
  expect(Linking.openURL).toHaveBeenCalledWith("https://devendram.com/upload.html");
});

test("loads the list again when the owner returns to the app", async () => {
  await open(live);
  listBooks.mockResolvedValue([live, draft]);
  await act(async () => changeState("background"));
  expect(listBooks).toHaveBeenCalledTimes(1);
  await act(async () => changeState("active"));
  expect(screen.getByText("Draft book")).toBeTruthy();
  await screen.unmount();
  expect(remove).toHaveBeenCalled();
});

test("does not load without a token", async () => {
  useAuth.mockReturnValue({ token: null, logout });
  await render(<Books />);
  expect(listBooks).not.toHaveBeenCalled();
});

test("publishes a draft", async () => {
  await open(draft);
  listBooks.mockResolvedValue([{ ...draft, published_at: live.published_at }]);
  await fireEvent.press(screen.getByText("Publish"));
  expect(publishBook).toHaveBeenCalledWith("t", 2);
  expect(await screen.findByText("Unpublish")).toBeTruthy();
});

test("explains why a draft is not ready", async () => {
  await open(live, draft);
  publishBook.mockRejectedValue(new Error("not ready"));
  await fireEvent.press(screen.getByText("Publish"));
  const message = "Select a PDF and write a summary first.";
  expect(await within(screen.getByTestId("book-2")).findByText(message)).toBeTruthy();
  expect(screen.getAllByText(message)).toHaveLength(1);
});

test("unpublishes a book", async () => {
  await open(live);
  await fireEvent.press(screen.getByText("Unpublish"));
  await waitFor(() => expect(unpublishBook).toHaveBeenCalledWith("t", 1));
});

test("edits the title and the summary", async () => {
  await open(live);
  await fireEvent.press(screen.getByText("Edit"));
  expect(screen.getByLabelText("Title").props.value).toBe("Live book");
  await fireEvent.changeText(screen.getByLabelText("Title"), " New title ");
  await fireEvent.changeText(screen.getByLabelText("Summary"), " New summary ");
  await fireEvent.press(screen.getByText("Save"));
  expect(saveBook).toHaveBeenCalledWith("t", 1, { title: "New title", summary: "New summary" });
  await waitFor(() => expect(screen.queryByLabelText("Title")).toBeNull());
});

test("keeps the typed text when the save fails", async () => {
  await open(live);
  saveBook.mockRejectedValue(new Error("invalid"));
  await fireEvent.press(screen.getByText("Edit"));
  await fireEvent.changeText(screen.getByLabelText("Summary"), "");
  await fireEvent.press(screen.getByText("Save"));
  expect(await screen.findByText("Check the title, the summary, and the slug.")).toBeTruthy();
  expect(screen.getByLabelText("Summary").props.value).toBe("");
});

test("Cancel closes the form without a save", async () => {
  await open(live);
  await fireEvent.press(screen.getByText("Edit"));
  await fireEvent.press(screen.getByText("Cancel"));
  expect(screen.queryByLabelText("Title")).toBeNull();
  expect(saveBook).not.toHaveBeenCalled();
});

test("asks before it deletes a book", async () => {
  await open(live);
  await fireEvent.press(screen.getByText("Delete"));
  expect(deleteBook).not.toHaveBeenCalled();
  const [title, name, [cancel, confirm]] = Alert.alert.mock.calls[0];
  expect([title, name, cancel.style, confirm.style]).toEqual(["Delete this book?", "Live book", "cancel", "destructive"]);
  listBooks.mockResolvedValue([]);
  await act(async () => confirm.onPress());
  expect(deleteBook).toHaveBeenCalledWith("t", 1);
  expect(screen.getByText("Nothing here yet.")).toBeTruthy();
});

test("shows a load error at the top", async () => {
  listBooks.mockRejectedValue(new Error("failed"));
  await render(<Books />);
  expect(await screen.findByText("Something went wrong. Try again.")).toBeTruthy();
  expect(logout).not.toHaveBeenCalled();
});

test("logs out on 401", async () => {
  listBooks.mockRejectedValue(new Error("unauthorized"));
  await render(<Books />);
  await waitFor(() => expect(logout).toHaveBeenCalled());
});

test("pull to refresh loads the list again", async () => {
  await open(live);
  listBooks.mockResolvedValue([draft]);
  await fireEvent(screen.getByTestId("books-list"), "refresh");
  expect(await screen.findByText("Draft book")).toBeTruthy();
});
