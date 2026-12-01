import Saved from "./gems/Saved";
import { socials } from "./layout";
import { openGraphFor } from "../lib/og";

export const metadata = {
  alternates: { canonical: "/", types: { "application/rss+xml": "/essays/feed.xml" } },
  openGraph: openGraphFor("/"),
};

const external = { target: "_blank", rel: "noopener noreferrer" };

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Devendra Mulewa",
  url: "https://devendram.com",
  jobTitle: "Software Engineer",
  sameAs: socials.map(([, href]) => href),
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      <h1 className="visually-hidden">Devendra Mulewa</h1>
      <p>
        I am Devendra, a holistic software engineer based in India. I design and build software systems and user
        experiences for businesses, currently on{" "}
        <a href="https://www.upwork.com/freelancers/~01f65a9370e897fcef?mp_source=share" {...external}>Upwork</a>.
      </p>
      <p>
        You can see my work on my <a href="https://github.com/dev-en-m" {...external}>GitHub</a>. I try to keep myself
        busy with whatever I can get my hands on, and I love to learn new <a href="/things.html">things</a>.
        I also write <a href="/essays">essays</a>.
      </p>
      <p>
        Always available for{" "}
        <a href="https://calendly.com/devendramulewa171/30min" {...external}>help and collaboration</a>. You can find me
        online on <a href="https://x.com/Devendra5101" {...external}>X</a> or{" "}
        <a href="https://linkedin.com/in/devendramulewa" {...external}>LinkedIn</a>.
      </p>
      <Saved today />
    </>
  );
}
