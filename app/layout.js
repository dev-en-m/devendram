import { Figtree } from "next/font/google";
import Link from "next/link";
import Nav from "./components/Nav";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], weight: ["400", "600"], display: "swap" });

const site = "https://devendram.com";
const description =
  "Devendra Mulewa is a software engineer in India. He builds software systems, developer tools, and AI products. Read his work, projects, and saved links.";

export const metadata = {
  metadataBase: new URL(site),
  title: "Devendra Mulewa | Software Engineer in India, Builder",
  description,
  alternates: { types: { "application/rss+xml": "/essays/feed.xml" } },
  openGraph: {
    type: "profile",
    siteName: "Devendra Mulewa",
    title: "Devendra Mulewa - Software Engineer",
    description,
    url: site,
    images: ["/images/og.jpg"],
  },
  twitter: { card: "summary_large_image", images: ["/images/og.jpg"] },
};

export const socials = [
  ["X", "https://x.com/Devendra5101"],
  ["LinkedIn", "https://linkedin.com/in/devendramulewa"],
  ["GitHub", "https://github.com/dev-en-m"],
  ["Upwork", "https://www.upwork.com/freelancers/~01f65a9370e897fcef?mp_source=share"],
];

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={figtree.className}>
      <body>
        <header>
          <p className="site-title">
            <Link href="/">Devendra</Link>
          </p>
          <Nav />
        </header>
        <main>{children}</main>
        <footer>
          <p>Devendra Mulewa</p>
          <ul>
            {socials.map(([label, href]) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </footer>
      </body>
    </html>
  );
}
