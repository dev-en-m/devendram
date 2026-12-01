import { expect, test } from "bun:test";
import { baseOpenGraph, openGraphFor, pageMeta, siteDescription, siteTitle } from "../../lib/og.js";

test("base open graph has no url", () => {
  expect(baseOpenGraph.url).toBeUndefined();
  expect(baseOpenGraph.images).toEqual(["/images/og.jpg"]);
});

test("openGraphFor adds the page path as url", () => {
  expect(openGraphFor("/work.html")).toEqual({ ...baseOpenGraph, url: "/work.html" });
});

test("pageMeta sets title, description, canonical, and matching open graph", () => {
  const meta = pageMeta("/work.html", "T", "D");
  expect(meta.title).toBe("T");
  expect(meta.description).toBe("D");
  expect(meta.alternates).toEqual({
    canonical: "/work.html",
    types: { "application/rss+xml": "/essays/feed.xml" },
  });
  expect(meta.openGraph).toEqual({ ...baseOpenGraph, title: "T", description: "D", url: "/work.html" });
});

test("base open graph uses the site title and description", () => {
  expect(baseOpenGraph.title).toBe(siteTitle);
  expect(baseOpenGraph.description).toBe(siteDescription);
});
