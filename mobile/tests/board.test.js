import {
  COLUMNS,
  createCard,
  deleteCard,
  describeError,
  listBoard,
  moveCard,
  tagsToText,
  textToTags,
  updateCard,
} from "../src/board";
import { request } from "../src/api";

jest.mock("../src/api", () => ({ request: jest.fn() }));

const reply = (status, data) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(data) });

beforeEach(() => request.mockReset());

test("columns", () => {
  expect(COLUMNS.map((c) => c.name)).toEqual(["Ideas", "To do", "Doing", "Done"]);
});

test("tags convert both ways", () => {
  expect(tagsToText(["a", "b"])).toBe("a · b");
  expect(textToTags("a · b, c ,,")).toEqual(["a", "b", "c"]);
});

test("describeError", () => {
  expect(describeError(new Error("invalid"))).toBe("Check the card and try again.");
  expect(describeError(new Error("x"))).toBe("Something went wrong. Try again.");
});

test("listBoard returns cards", async () => {
  request.mockReturnValue(reply(200, [{ id: 1 }]));
  expect(await listBoard("t")).toEqual([{ id: 1 }]);
  expect(request).toHaveBeenCalledWith("/api/board", { token: "t" });
});

test("createCard posts", async () => {
  request.mockReturnValue(reply(201, { id: 2 }));
  expect(await createCard("t", { col: "todo", title: "A" })).toEqual({ id: 2 });
  expect(request).toHaveBeenCalledWith("/api/board", { method: "POST", token: "t", body: { col: "todo", title: "A" } });
});

test("updateCard patches", async () => {
  request.mockReturnValue(reply(200, { id: 2 }));
  await updateCard("t", 2, { title: "B" });
  expect(request).toHaveBeenCalledWith("/api/board/2", { method: "PATCH", token: "t", body: { title: "B" } });
});

test("moveCard patches the move path", async () => {
  request.mockReturnValue(reply(200, { id: 2 }));
  await moveCard("t", 2, "doing", 0);
  expect(request).toHaveBeenCalledWith("/api/board/2/move", {
    method: "PATCH",
    token: "t",
    body: { col: "doing", index: 0 },
  });
});

test("deleteCard resolves on 204", async () => {
  request.mockReturnValue(Promise.resolve({ ok: true, status: 204 }));
  await expect(deleteCard("t", 2)).resolves.toBeUndefined();
  expect(request).toHaveBeenCalledWith("/api/board/2", { method: "DELETE", token: "t" });
});

test("errors map by status", async () => {
  request.mockReturnValue(reply(401, {}));
  await expect(listBoard("t")).rejects.toThrow("unauthorized");
  request.mockReturnValue(reply(400, {}));
  await expect(listBoard("t")).rejects.toThrow("invalid");
  request.mockReturnValue(reply(404, {}));
  await expect(listBoard("t")).rejects.toThrow("not found");
  request.mockReturnValue(reply(500, {}));
  await expect(deleteCard("t", 1)).rejects.toThrow("failed");
});
