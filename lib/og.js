export const siteTitle = "Devendra Mulewa | Software Engineer in India, Builder";
export const siteDescription =
  "Devendra Mulewa is a software engineer in India. He builds software systems, developer tools, and AI products. Read his work, projects, and saved links.";

export const imageAlt = "Devendra Mulewa, software engineer in India";

export const twitter = {
  card: "summary_large_image",
  creator: "@Devendra5101",
  images: [{ url: "/images/share-card.png", alt: imageAlt }],
};

export const baseOpenGraph = {
  type: "profile",
  siteName: "Devendra Mulewa",
  title: siteTitle,
  description: siteDescription,
  images: [{ url: "/images/share-card.png", alt: imageAlt }],
};

export const openGraphFor = (path) => ({ ...baseOpenGraph, url: path });

export const pageMeta = (path, title, description) => ({
  title,
  description,
  alternates: { canonical: path, types: { "application/rss+xml": "/essays/feed.xml" } },
  openGraph: { ...baseOpenGraph, type: "website", title, description, url: path },
});
