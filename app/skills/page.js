import { pageMeta } from "../../lib/og";
import { itemList } from "../../lib/schema";

export const metadata = pageMeta("/skills.html", "Claude Skills by Devendra Mulewa, Software Engineer", "Claude skills made by Devendra Mulewa, a software engineer in India. Read what each skill does, see example prompts, and download the file to add to Claude.");

const skills = [
  {
    title: "Project Learning Orchestrator",
    file: "project-learning-orchestrator.skill",
    summary:
      "Turns a brief, a product requirements document, or a job post into a build-along. A beginner builds a real project, one small case at a time, and understands each part.",
    points: [
      "Checks that the project fits your level, and shows the finish line first.",
      "Splits the project into small cases. Each case ends with something that runs.",
      "Gives code in small chunks, and waits for your result before the next step.",
      "Saves a learning map and your answers, so you can stop and come back.",
    ],
    prompts: ["teach me to build this", "next case", "where was I"],
  },
];

const items = skills.map(({ title, file }) => ({ name: title, url: `https://devendram.com/skills/${file}` }));

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList("/skills.html", "Skills", items)) }} />
      <section aria-labelledby="skills-heading">
        <h1 id="skills-heading" className="page-head">Skills</h1>
        <p>
          Skills I make for Claude. To install one, download the file. In Claude, open Customize, then Skills. Select
          Add, then Upload skill.
        </p>
        {skills.map(({ title, file, summary, points, prompts }) => (
          <article key={file} className="work-item">
            <h2>{title}</h2>
            <p>{summary}</p>
            <ul className="work-points">
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <p>Try: {prompts.map((prompt) => `“${prompt}”`).join(", ")}.</p>
            <p className="work-links">
              <a href={`/skills/${file}`} download aria-label={`Download ${title}`}>
                Download
              </a>
            </p>
          </article>
        ))}
      </section>
    </>
  );
}
