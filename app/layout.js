import { Figtree } from "next/font/google";
import Link from "next/link";
import Nav from "./components/Nav";
import "./globals.css";
import { baseOpenGraph, siteDescription, siteTitle, twitter } from "../lib/og";

const figtree = Figtree({ subsets: ["latin"], weight: ["400", "600"], display: "swap" });

const site = "https://devendram.com";

export const metadata = {
  metadataBase: new URL(site),
  title: siteTitle,
  description: siteDescription,
  alternates: { types: { "application/rss+xml": "/essays/feed.xml" } },
  openGraph: baseOpenGraph,
  twitter,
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
            <li>
              <a href="/essays">Essays</a>
            </li>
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
