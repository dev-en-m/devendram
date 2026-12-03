import * as Updates from "expo-updates";
import { applyUpdate } from "../src/updates";

jest.mock("expo-updates", () => ({
  isEnabled: true,
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
  reloadAsync: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  Updates.isEnabled = true;
});

test("does nothing when updates are off", async () => {
  Updates.isEnabled = false;
  await applyUpdate();
  expect(Updates.checkForUpdateAsync).not.toHaveBeenCalled();
});

test("does not download when no update exists", async () => {
  Updates.checkForUpdateAsync.mockResolvedValue({ isAvailable: false });
  await applyUpdate();
  expect(Updates.fetchUpdateAsync).not.toHaveBeenCalled();
  expect(Updates.reloadAsync).not.toHaveBeenCalled();
});

test("downloads the update and reloads the app", async () => {
  Updates.checkForUpdateAsync.mockResolvedValue({ isAvailable: true });
  await applyUpdate();
  expect(Updates.fetchUpdateAsync).toHaveBeenCalled();
  expect(Updates.reloadAsync).toHaveBeenCalled();
});

test("ignores network errors", async () => {
  Updates.checkForUpdateAsync.mockRejectedValue(new Error("offline"));
  await expect(applyUpdate()).resolves.toBeUndefined();
  expect(Updates.reloadAsync).not.toHaveBeenCalled();
});
