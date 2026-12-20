const SITE = "https://devendram.com";

export const itemList = (path, name, names) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name,
  url: SITE + path,
  numberOfItems: names.length,
  itemListElement: names.map((item, index) => ({ "@type": "ListItem", position: index + 1, ...(typeof item === "string" ? { name: item } : item) })),
});
