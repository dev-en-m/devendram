import { expect, test } from "bun:test";
import { itemList } from "../../lib/schema.js";

test("itemList builds a numbered ItemList with the page url", () => {
  expect(itemList("/work.html", "Work", ["A", "B"])).toEqual({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Work",
    url: "https://devendram.com/work.html",
    numberOfItems: 2,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "A" },
      { "@type": "ListItem", position: 2, name: "B" },
    ],
  });
});

test("itemList adds a url to an item that has one", () => {
  expect(itemList("/work.html", "Work", ["A", { name: "B", url: "https://b.test" }]).itemListElement).toEqual([
    { "@type": "ListItem", position: 1, name: "A" },
    { "@type": "ListItem", position: 2, name: "B", url: "https://b.test" },
  ]);
});
