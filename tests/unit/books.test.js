import { expect, test } from "bun:test";
import { bookMessages, MAX_PDF, toSlug } from "../../shared/books.js";

test("the message for a large PDF gives the real limit", () => {
  expect(bookMessages["too large"]).toContain(`${MAX_PDF / 1024 / 1024} MB`);
});

test("toSlug makes a slug that the API accepts", () => {
  expect(toSlug(" Measure First ")).toBe("measure-first");
  expect(toSlug("Café: 100% -- Go!")).toBe("cafe-100-go");
  expect(toSlug("lead-flow")).toBe("lead-flow");
  expect(toSlug(`${"a".repeat(79)} b`)).toBe("a".repeat(79));
  expect(toSlug("!?")).toBe("");
});
