import { fireEvent, render, screen } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import Login from "../src/app/login";
import { useAuth } from "../src/auth";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));
jest.mock("../src/auth", () => ({ useAuth: jest.fn() }));

const replace = jest.fn();
const login = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  useRouter.mockReturnValue({ replace });
  useAuth.mockReturnValue({ login });
});

test("shows the design texts", async () => {
  await render(<Login />);
  expect(screen.getByText("Devendra Mulewa")).toBeTruthy();
  expect(screen.getByText("Log in")).toBeTruthy();
  expect(screen.getByText("API token")).toBeTruthy();
  expect(screen.getByText("Continue")).toBeTruthy();
  expect(screen.getByText("Stored on this phone only.")).toBeTruthy();
  expect(screen.getByLabelText("API token").props.secureTextEntry).toBe(true);
  expect(screen.queryByText("That token does not work.")).toBeNull();
});

test("goes to the home screen when login works", async () => {
  login.mockResolvedValue(true);
  await render(<Login />);
  await fireEvent.changeText(screen.getByLabelText("API token"), "abc");
  await fireEvent.press(screen.getByText("Continue"));
  expect(login).toHaveBeenCalledWith("abc");
  expect(replace).toHaveBeenCalledWith("/");
});

test("shows an error when login fails", async () => {
  login.mockResolvedValue(false);
  await render(<Login />);
  await fireEvent.changeText(screen.getByLabelText("API token"), "bad");
  await fireEvent.press(screen.getByText("Continue"));
  expect(await screen.findByText("That token does not work.")).toBeTruthy();
  expect(replace).not.toHaveBeenCalled();
});
