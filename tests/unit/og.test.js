import { expect, test } from "bun:test";
import { baseOpenGraph, openGraphFor } from "../../lib/og.js";

test("base open graph has no url", () => {
  expect(baseOpenGraph.url).toBeUndefined();
  expect(baseOpenGraph.images).toEqual(["/images/devm.png"]);
});

test("openGraphFor adds the page path as url", () => {
  expect(openGraphFor("/work.html")).toEqual({ ...baseOpenGraph, url: "/work.html" });
});
