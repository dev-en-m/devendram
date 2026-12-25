import { Inter, PT_Serif } from "next/font/google";
import Link from "next/link";
import Nav from "./components/Nav";
import SiteName from "./components/SiteName";
import "./globals.css";
import { baseOpenGraph, siteDescription, siteTitle, twitter } from "../lib/og";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "700"], display: "swap", variable: "--font-sans" });
const serif = PT_Serif({ subsets: ["latin"], weight: ["400", "700"], display: "swap", variable: "--font-serif" });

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
];

const analyticsScripts = ["/analytics.js", "/_vercel/insights/script.js", "/_vercel/speed-insights/script.js"];

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable}`}>
      <body>
        <header>
          <Link href="/" className="monogram" aria-label="DM, Devendra Mulewa, home">
            DM
          </Link>
          <Nav />
        </header>
        <main>
          <SiteName />
          {children}
        </main>
        <footer>
          <p>© Devendra Mulewa</p>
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
        {process.env.NODE_ENV === "production" && analyticsScripts.map((src) => <script key={src} src={src} defer />)}
      </body>
    </html>
  );
}
