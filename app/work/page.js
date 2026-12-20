import { pageMeta } from "../../lib/og";
import { itemList } from "../../lib/schema";

export const metadata = pageMeta("/work.html", 'Work History of Devendra Mulewa, Senior Software Engineer', 'Work history of Devendra Mulewa, a senior software engineer in Bengaluru. See AI products, agent harnesses, API test automation, and team leadership roles.');

const roles = [
  {
    title: "Senior Software Engineer",
    org: "Independent",
    when: "Jan 2026 – Present · Bengaluru, India",
    points: [
      "Kluff: I was a member of the 0 to 1 team. I worked on the memory layer, the product, workflows, integrations and proofs of concept.",
      "Slurp AI: a Kluff product that answers questions about code repositories in Slack and Microsoft Teams. I owned the Microsoft Teams integration end to end.",
      "Daintree: a new AI agent harness by SiteOrigin. As an individual contributor, I owned the Linux and Windows platforms. I found and fixed issues so the product shipped without problems.",
      "Document suite for lawyers: for an individual client, I collected the pain points of users and turned them into user journeys. I delivered the product design and the UX as a product engineer.",
      "MachineCert: a new product by LogMeOnce. I found weak points and bugs in the platform and proposed improvements for delivery.",
    ],
    links: [
      { name: "Kluff", url: "https://kluff.com" },
      { name: "Slurp AI", url: "https://slurpai.com/engineering" },
      { name: "Daintree", url: "https://daintree.org" },
    ],
  },
  {
    title: "Technical Head",
    org: "Emeelan Private Limited",
    when: "Oct 2023 – Dec 2025 · Bengaluru, India",
    points: [
      "I led the architecture and development of an AI API test automation platform. It generates and evaluates test cases from uploaded Swagger specifications, so teams do much less manual API testing.",
      "I built a testing system with k6 performance tests, test data generation, and live monitoring and analytics with the ELK stack and InfluxDB.",
      "I designed a full-stack solution with Python, Flask, PostgreSQL and Electron.",
      "I built AI evaluation with agentic methods, RAG and custom prompts. It gives automatic feedback on test case quality and coverage.",
      "I designed scalable cloud storage on AWS S3 for enterprise testing data.",
      "I built a content management system with Strapi and Refine for platform administration and user management.",
      "I owned the technical roadmap and led the development work.",
    ],
  },
  {
    title: "Lead Software Engineer",
    org: "HPH Technology LLP",
    when: "Oct 2023 – Oct 2024 · Bengaluru, India",
    points: [
      "I worked with UX designers and stakeholders to define requirements and deliver easy-to-use products.",
      "I managed a team of three interns, set project milestones and kept delivery on time.",
      "I led the integration of client systems with DigiLocker to make document management simpler.",
      "I designed the schema for a Learning Management System and wrote its client-side logic.",
      "I built the interfaces with React, Redux and GraphQL, managed client data with Refine, and built the backend services with Strapi.",
    ],
  },
  {
    title: "Student Mentor",
    org: "Microverse",
    when: "Jun 2023 – Jan 2024 · San Francisco, CA (Remote)",
    points: [
      "I mentored junior web developers at a YC-backed startup and gave technical support through code reviews.",
      "I proposed changes to code organization to improve code quality and performance.",
    ],
    tags: ["Agile Software Development", "Gitflow", "Test-driven Development", "Pair Programming", "Mentorship", "Peer Code Review"],
  },
];

const heading = (role) => `${role.title}, ${role.org}`;

export default function Page() {
  return (
    <>
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList("/work.html", "Work", roles.map((role) => (role.links ? { name: heading(role), url: role.links[0].url } : heading(role))))) }} />
<section id="work-items" aria-labelledby="work-heading">
                <h1 id="work-heading" className="page-head">Work</h1>
                {roles.map((role) => (
                    <div className="work-item" key={role.org}>
                        <div className="work-item-data">
                            <p className="thing-date">{role.when}</p>
                            <h2>{heading(role)}</h2>
                            <ul className="work-points">
                                {role.points.map((point) => <li key={point}>{point}</li>)}
                            </ul>
                            {role.tags && (
                                <ul className="work-tags" aria-label={`${role.org} skills`}>
                                    {role.tags.map((tag) => <li key={tag}>{tag}</li>)}
                                </ul>
                            )}
                            {role.links && (
                                <p className="work-links">
                                    {role.links.map((link) => (
                                        <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.name}</a>
                                    ))}
                                </p>
                            )}
                        </div>
                    </div>
                ))}
            </section>
            <p className="archive-link">
                <a href="archive.html">View older projects in the archive</a>
            </p>
    </>
  );
}
