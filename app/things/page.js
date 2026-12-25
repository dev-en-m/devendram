import { pageMeta } from "../../lib/og";
import { itemList } from "../../lib/schema";

export const metadata = pageMeta("/things.html", 'Things Built by Devendra Mulewa, Software Engineer', 'Things built by Devendra Mulewa, a software engineer: a Rust HTTP client, a sharded Go search engine, an AI data agent, n8n workflows, and a Docker deploy kit.');

const things = [
  { title: "Group Chat Awards", date: "2026-12-16", label: "December 16, 2026", repo: "group-chat-awards" },
  { title: "Tern", date: "2026-12-14", label: "December 14, 2026", repo: "tern" },
  { title: "Pulse", date: "2026-12-09", label: "December 9, 2026", repo: "pulse" },
  { title: "Search Engine", date: "2026-12-05", label: "December 5, 2026", repo: "search-engine" },
  { title: "Lead Flow", date: "2026-11", label: "November 2026", repo: "durable-n8n-workflow" },
  { title: "Deploy Kit", date: "2026-10", label: "October 2026", repo: "deployment-kit" },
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
