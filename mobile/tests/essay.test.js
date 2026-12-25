import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import Essay from "../src/app/essays/[id]";
import { deleteEssay, getEssay } from "../src/essays";
import { useAuth } from "../src/auth";

const mockDismissTo = jest.fn();
jest.mock("expo-router", () => {
  const { Text } = require("react-native");
  return {
    Link: ({ children, href }) => <Text accessibilityHint={JSON.stringify(href)}>{children}</Text>,
    useLocalSearchParams: () => ({ id: "7" }),
    useRouter: () => ({ dismissTo: mockDismissTo }),
  };
});
jest.mock("../src/auth", () => ({ useAuth: jest.fn() }));
jest.mock("../src/api", () => ({ request: jest.fn() }));
jest.mock("../src/essays", () => ({ ...jest.requireActual("../src/essays"), getEssay: jest.fn(), deleteEssay: jest.fn() }));

const logout = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ token: "t", logout });
});

test("shows the essay in paragraphs", async () => {
  getEssay.mockResolvedValue({ id: 7, title: "Hello", body: "First.\n\nSecond.\n\n\n\nThird.", published_at: null });
  await render(<Essay />);
  expect(await screen.findByText("Hello")).toBeTruthy();
  expect(screen.getByText("Draft")).toBeTruthy();
  expect(screen.getByText("First.")).toBeTruthy();
  expect(screen.getByText("Second.")).toBeTruthy();
  expect(screen.getByText("Third.")).toBeTruthy();
  expect(screen.getByText("← Essays").props.accessibilityHint).toContain("/essays");
  expect(screen.getByText("Edit").props.accessibilityHint).toContain("/write");
  expect(getEssay).toHaveBeenCalledWith("t", "7");
});

test("shows a published essay with an empty body", async () => {
  getEssay.mockResolvedValue({ id: 7, title: "Hi", body: null, published_at: "2026-11-05T00:00:00Z" });
  await render(<Essay />);
  expect(await screen.findByText("Published November 2026")).toBeTruthy();
});

test("shows an error", async () => {
  getEssay.mockRejectedValue(new Error("not found"));
  await render(<Essay />);
  expect(await screen.findByText("That essay no longer exists.")).toBeTruthy();
  expect(logout).not.toHaveBeenCalled();
});

test("logs out on 401", async () => {
  getEssay.mockRejectedValue(new Error("unauthorized"));
  await render(<Essay />);
  await waitFor(() => expect(logout).toHaveBeenCalled());
});

const shown = () => getEssay.mockResolvedValue({ id: 7, title: "Hello", body: "x", published_at: null });

test("delete asks first and can be cancelled", async () => {
  shown();
  await render(<Essay />);
  await fireEvent.press(await screen.findByText("Delete"));
  expect(screen.getByText("Delete this essay?")).toBeTruthy();
  await fireEvent.press(screen.getByText("Cancel"));
  expect(screen.queryByText("Delete this essay?")).toBeNull();
  expect(deleteEssay).not.toHaveBeenCalled();
});

test("confirmed delete removes the essay and goes back", async () => {
  shown();
  deleteEssay.mockResolvedValue();
  await render(<Essay />);
  await fireEvent.press(await screen.findByText("Delete"));
  await fireEvent.press(screen.getByText("Yes, delete"));
  await waitFor(() => expect(mockDismissTo).toHaveBeenCalledWith("/essays"));
  expect(deleteEssay).toHaveBeenCalledWith("t", "7");
});

test("failed delete shows the error", async () => {
  shown();
  deleteEssay.mockRejectedValue(new Error("not found"));
  await render(<Essay />);
  await fireEvent.press(await screen.findByText("Delete"));
  await fireEvent.press(screen.getByText("Yes, delete"));
  expect(await screen.findByText("That essay no longer exists.")).toBeTruthy();
  expect(logout).not.toHaveBeenCalled();
});

test("delete logs out on 401", async () => {
  shown();
  deleteEssay.mockRejectedValue(new Error("unauthorized"));
  await render(<Essay />);
  await fireEvent.press(await screen.findByText("Delete"));
  await fireEvent.press(screen.getByText("Yes, delete"));
  await waitFor(() => expect(logout).toHaveBeenCalled());
});
