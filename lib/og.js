export const baseOpenGraph = {
  type: "profile",
  siteName: "Devendra Mulewa",
  title: "Devendra Mulewa - Software Engineer",
  description:
    "Software engineer in India designing and building software systems, developer tools, and user experiences for businesses.",
  images: ["/images/devm.png"],
};

export const openGraphFor = (path) => ({ ...baseOpenGraph, url: path });
