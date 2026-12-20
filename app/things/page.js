import { pageMeta } from "../../lib/og";
import { itemList } from "../../lib/schema";

export const metadata = pageMeta("/things.html", 'Things Built by Devendra Mulewa, Software Engineer', 'Things built and explored by Devendra Mulewa, a software engineer. See AI and RAG tools, workflow automation, deploy kits, and open source side projects.');

const things = [
  { title: "Lead Flow", date: "2026-11", label: "November 2026", repo: null },
  { title: "Deploy Kit", date: "2026-10", label: "October 2026", repo: "deployment-kit" },
  { title: "Interests Filter for X", date: "2026-10", label: "October 2026", repo: "x-interests-filter" },
  { title: "User Core", date: "2026-08-05", label: "August 5, 2026", repo: "user-core" },
  { title: "pls", date: "2026-08-05", label: "August 5, 2026", repo: "pls" },
  { title: "LLM Judge Harness", date: "2026-07-29", label: "July 29, 2026", repo: "special-octa-harness" },
  { title: "Career RAG", date: "2026-07-20", label: "July 20, 2026", repo: "career-rag" },
  { title: "Profile RAG", date: "2026-07-15", label: "July 15, 2026", repo: "profile-rag" },
  { title: "Loop", date: "2026-02-20", label: "February 20, 2026", repo: "loop" },
];

const items = things.map((thing) => (thing.repo ? { name: thing.title, url: `https://github.com/dev-en-m/${thing.repo}` } : thing.title));

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList("/things.html", "Things", items)) }} />
      <section id="work-items" aria-labelledby="things-heading">
        <h1 id="things-heading" className="page-head">Things</h1>
        {things.map(({ title, date, label, repo }) => (
          <article key={title} className="thing-row">
            <h2>
              {repo ? (
                <a href={`https://github.com/dev-en-m/${repo}`} target="_blank" rel="noopener noreferrer">
                  {title}
                </a>
              ) : (
                title
              )}
            </h2>
            <p className="thing-date">
              <time dateTime={date}>{label}</time>
            </p>
          </article>
        ))}
      </section>
    </>
  );
}
