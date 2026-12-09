import { Linking } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import Board from "../src/app/board";
import { createCard, deleteCard, listBoard, moveCard, updateCard } from "../src/board";
import { useAuth } from "../src/auth";

jest.mock("../src/auth", () => ({ useAuth: jest.fn() }));
jest.mock("../src/api", () => ({ request: jest.fn() }));
jest.mock(
  "../src/components/Header",
  () => {
    const { Text } = require("react-native");
    return { __esModule: true, default: ({ current }) => <Text>header-{current}</Text> };
  }
);
jest.mock("../src/board", () => ({
  ...jest.requireActual("../src/board"),
  listBoard: jest.fn(),
  createCard: jest.fn(),
  updateCard: jest.fn(),
  moveCard: jest.fn(),
  deleteCard: jest.fn(),
}));

const logout = jest.fn();
const cards = [
  { id: 1, col: "ideas", title: "Idea one", note: "a note https://a.test/x", tags: ["x", "y"] },
  { id: 2, col: "todo", title: "Todo one", note: "", tags: [] },
  { id: 3, col: "done", title: "Done one", note: "", tags: [] },
  { id: 4, col: "todo", title: "Todo two", note: "", tags: [] },
];

beforeEach(() => {
  jest.resetAllMocks();
  useAuth.mockReturnValue({ token: "t", logout });
  listBoard.mockResolvedValue(cards);
  createCard.mockResolvedValue({});
  updateCard.mockResolvedValue({});
  moveCard.mockResolvedValue({});
  deleteCard.mockResolvedValue(undefined);
});

test("shows the first column and header", async () => {
  await render(<Board />);
  expect(await screen.findByText("Idea one")).toBeTruthy();
  expect(screen.getByText(/a note/)).toBeTruthy();
  expect(screen.getByText("x · y")).toBeTruthy();
  expect(screen.getByText("header-board")).toBeTruthy();
  expect(screen.queryByText("Todo one")).toBeNull();
  expect(screen.queryByText("Move to Ideas")).toBeNull();
  expect(screen.getByText("Move to To do")).toBeTruthy();
});

test("opens a link in a card note", async () => {
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  await render(<Board />);
  await fireEvent.press(await screen.findByText("https://a.test/x"));
  expect(open).toHaveBeenCalledWith("https://a.test/x");
});

test("switches columns and shows empty state", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  await fireEvent.press(screen.getByText("To do (2)"));
  expect(screen.getByText("Todo one")).toBeTruthy();
  await fireEvent.press(screen.getByText("Doing (0)"));
  expect(screen.getByText("Nothing here yet.")).toBeTruthy();
});

test("moves a card forward to the end of the next column", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  await fireEvent.press(screen.getByText("Move to To do"));
  await waitFor(() => expect(moveCard).toHaveBeenCalledWith("t", 1, "todo", 2));
  expect(listBoard).toHaveBeenCalledTimes(2);
});

test("moves a card back", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  await fireEvent.press(screen.getByText("Done (1)"));
  expect(screen.queryByText("Move to Done")).toBeNull();
  await fireEvent.press(screen.getByText("Move to Doing"));
  await waitFor(() => expect(moveCard).toHaveBeenCalledWith("t", 3, "doing", 0));
});

test("adds a card to the current column", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  await fireEvent.changeText(screen.getByPlaceholderText("New card"), "  Fresh ");
  await fireEvent.press(screen.getByText("Add"));
  await waitFor(() => expect(createCard).toHaveBeenCalledWith("t", { col: "ideas", title: "Fresh" }));
  expect(screen.getByPlaceholderText("New card").props.value).toBe("");
});

test("ignores an empty title when adding", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  await fireEvent.press(screen.getByText("Add"));
  expect(createCard).not.toHaveBeenCalled();
});

test("edits a card", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  await fireEvent.press(screen.getByText("Edit"));
  expect(screen.getByPlaceholderText("Title").props.value).toBe("Idea one");
  expect(screen.getByPlaceholderText("Tags").props.value).toBe("x · y");
  await fireEvent.changeText(screen.getByPlaceholderText("Title"), " New title ");
  await fireEvent.changeText(screen.getByPlaceholderText("Note"), " new note ");
  await fireEvent.changeText(screen.getByPlaceholderText("Tags"), "p, q");
  await fireEvent.press(screen.getByText("Save"));
  await waitFor(() =>
    expect(updateCard).toHaveBeenCalledWith("t", 1, { title: "New title", note: "new note", tags: ["p", "q"] })
  );
});

test("does not save an empty title", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  await fireEvent.press(screen.getByText("Edit"));
  await fireEvent.changeText(screen.getByPlaceholderText("Title"), " ");
  await fireEvent.press(screen.getByText("Save"));
  expect(updateCard).not.toHaveBeenCalled();
});

test("cancels an edit", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  await fireEvent.press(screen.getByText("Edit"));
  await fireEvent.press(screen.getByText("Cancel"));
  expect(screen.queryByPlaceholderText("Title")).toBeNull();
});

test("deletes a card", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  await fireEvent.press(screen.getByText("Edit"));
  await fireEvent.press(screen.getByText("Delete"));
  await waitFor(() => expect(deleteCard).toHaveBeenCalledWith("t", 1));
});

test("shows an error on a failed load", async () => {
  listBoard.mockRejectedValue(new Error("failed"));
  await render(<Board />);
  expect(await screen.findByText("Something went wrong. Try again.")).toBeTruthy();
  expect(logout).not.toHaveBeenCalled();
});

test("logs out on 401", async () => {
  listBoard.mockRejectedValue(new Error("unauthorized"));
  await render(<Board />);
  await waitFor(() => expect(logout).toHaveBeenCalled());
});

test("shows an error when an action fails", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  moveCard.mockRejectedValue(new Error("not found"));
  await fireEvent.press(screen.getByText("Move to To do"));
  expect(await screen.findByText("That card no longer exists.")).toBeTruthy();
  expect(logout).not.toHaveBeenCalled();
});

test("logs out when an action is unauthorized", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  moveCard.mockRejectedValue(new Error("unauthorized"));
  await fireEvent.press(screen.getByText("Move to To do"));
  await waitFor(() => expect(logout).toHaveBeenCalled());
});

test("pull to refresh reloads", async () => {
  await render(<Board />);
  await screen.findByText("Idea one");
  await fireEvent(screen.getByTestId("board-list"), "refresh");
  await waitFor(() => expect(listBoard).toHaveBeenCalledTimes(2));
});
