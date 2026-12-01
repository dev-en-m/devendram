export const siteTitle = "Devendra Mulewa | Software Engineer in India, Builder";
export const siteDescription =
  "Devendra Mulewa is a software engineer in India. He builds software systems, developer tools, and AI products. Read his work, projects, and saved links.";

export const baseOpenGraph = {
  type: "profile",
  siteName: "Devendra Mulewa",
  title: siteTitle,
  description: siteDescription,
  images: ["/images/og.jpg"],
};

export const openGraphFor = (path) => ({ ...baseOpenGraph, url: path });

export const pageMeta = (path, title, description) => ({
  title,
  description,
  alternates: { canonical: path, types: { "application/rss+xml": "/essays/feed.xml" } },
  openGraph: { ...baseOpenGraph, title, description, url: path },
});
