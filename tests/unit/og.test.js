import { expect, test } from "bun:test";
import { baseOpenGraph, imageAlt, openGraphFor, pageMeta, siteDescription, siteTitle, twitter } from "../../lib/og.js";

test("base open graph has no url", () => {
  expect(baseOpenGraph.url).toBeUndefined();
  expect(baseOpenGraph.images).toEqual([{ url: "/images/share-card.png", alt: imageAlt }]);
  expect(baseOpenGraph.type).toBe("profile");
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
  expect(meta.openGraph).toEqual({ ...baseOpenGraph, type: "website", title: "T", description: "D", url: "/work.html" });
});

test("base open graph uses the site title and description", () => {
  expect(baseOpenGraph.title).toBe(siteTitle);
  expect(baseOpenGraph.description).toBe(siteDescription);
});

test("twitter card names the creator and the image alt", () => {
  expect(twitter).toEqual({
    card: "summary_large_image",
    creator: "@Devendra5101",
    images: [{ url: "/images/share-card.png", alt: imageAlt }],
  });
});
