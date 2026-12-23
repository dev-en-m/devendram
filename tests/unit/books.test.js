import { expect, test } from "bun:test";
import { bookMessages, MAX_PDF } from "../../shared/books.js";

test("the message for a large PDF gives the real limit", () => {
  expect(bookMessages["too large"]).toContain(`${MAX_PDF / 1024 / 1024} MB`);
});
