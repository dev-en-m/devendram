import Saved from "./gems/Saved";
import { socials } from "./layout";
import { openGraphFor, siteDescription } from "../lib/og";
import { books } from "../shared/books.js";

export const metadata = {
  alternates: { canonical: "/", types: { "application/rss+xml": "/essays/feed.xml" } },
  openGraph: openGraphFor("/"),
};

const external = { target: "_blank", rel: "noopener noreferrer" };

const site = "https://devendram.com";

const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${site}/#person`,
      name: "Devendra Mulewa",
      url: site,
      jobTitle: "Software Engineer",
      description: siteDescription,
      knowsAbout: ["Software systems", "Developer tools", "AI products"],
      sameAs: socials.map(([, href]) => href),
    },
    {
      "@type": "WebSite",
      "@id": `${site}/#website`,
      url: site,
      name: "Devendra Mulewa",
      inLanguage: "en",
      publisher: { "@id": `${site}/#person` },
    },
  ],
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <p>
        I am Devendra, a holistic software engineer based in India. I design and build software systems and user
        experiences for businesses.
      </p>
      <p>
        I think from first principles. I start from what must be true, not from how things are usually done. Curiosity
        is my compass, as <a href="https://paulgraham.com/think.html" {...external}>Paul Graham</a> puts it, so I
        follow the questions that do not leave me alone.
      </p>
      <p>
        I build a lot of proofs of concept, because I understand a problem best when I build it. I know a little about
        many things, and I use that breadth to see the trade-offs before I choose one.
      </p>
      <p>
        You can see my work on my <a href="https://github.com/dev-en-m" {...external}>GitHub</a>. I try to keep myself
        busy with whatever I can get my hands on, and I love to learn new <a href="/things.html">things</a>.
        I also write <a href="/essays">essays</a> and share <a href="/skills.html">skills</a> I make for Claude.
      </p>
      <p>
        I am open to work on any technical challenge, and I am looking for my people, those who think and build this
        way. Always available for{" "}
        <a href="https://calendly.com/devendramulewa171/30min" {...external}>help and collaboration</a>. You can find me
        online on <a href="https://x.com/Devendra5101" {...external}>X</a> or{" "}
        <a href="https://linkedin.com/in/devendramulewa" {...external}>LinkedIn</a>.
      </p>
      <section className="gems-section" aria-labelledby="books-heading">
        <h2 id="books-heading">Books</h2>
        <ul>
          {books.slice(0, 3).map(({ slug, title }) => (
            <li key={slug}>
              <a href="/books.html">{title}</a>
            </li>
          ))}
        </ul>
      </section>
      <Saved today />
    </>
  );
}
