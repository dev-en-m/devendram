import { act, renderHook, waitFor } from "@testing-library/react-native";
import * as SecureStore from "expo-secure-store";
import { AuthProvider, useAuth } from "../src/auth";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

beforeEach(() => {
  jest.clearAllMocks();
  SecureStore.getItemAsync.mockResolvedValue(null);
  global.fetch = jest.fn(() => Promise.resolve({ status: 200 }));
});

async function ready() {
  const hook = await renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  return hook.result;
}

test("reads the stored token", async () => {
  SecureStore.getItemAsync.mockResolvedValue("stored");
  const result = await ready();
  expect(SecureStore.getItemAsync).toHaveBeenCalledWith("gems_token");
  expect(result.current.token).toBe("stored");
});

test("is ready with no token when nothing is stored", async () => {
  const result = await ready();
  expect(result.current.token).toBeNull();
});

test("login stores the token on 200", async () => {
  const result = await ready();
  let ok;
  await act(async () => {
    ok = await result.current.login("abc");
  });
  expect(ok).toBe(true);
  expect(fetch).toHaveBeenCalledWith(
    "https://api.devendram.com/api/bookmarks",
    expect.objectContaining({ headers: { authorization: "Bearer abc" } }),
  );
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith("gems_token", "abc");
  expect(result.current.token).toBe("abc");
});

test("login fails on a non 200 status", async () => {
  fetch.mockResolvedValue({ status: 401 });
  const result = await ready();
  let ok;
  await act(async () => {
    ok = await result.current.login("bad");
  });
  expect(ok).toBe(false);
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  expect(result.current.token).toBeNull();
});

test("login fails on a network error", async () => {
  fetch.mockRejectedValue(new Error("down"));
  const result = await ready();
  let ok;
  await act(async () => {
    ok = await result.current.login("abc");
  });
  expect(ok).toBe(false);
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
});

test("logout clears the token", async () => {
  SecureStore.getItemAsync.mockResolvedValue("stored");
  const result = await ready();
  await act(async () => {
    await result.current.logout();
  });
  expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith("gems_token");
  expect(result.current.token).toBeNull();
});
