import { pageMeta } from "../../lib/og";
import { itemList } from "../../lib/schema";

export const metadata = pageMeta("/work.html", 'Work History of Devendra Mulewa, Senior Software Engineer', 'Work history of Devendra Mulewa, a senior software engineer in Bengaluru. See AI products, agent harnesses, API test automation, and team leadership roles.');

const roles = [
  {
    title: "IC Lead Software Engineer",
    org: "Independent",
    when: "Jan 2026 – Present · Bengaluru, India",
    points: [
      "Kluff: Owned the memory ontology, product workflows, integrations and proofs of concept. Replaced the separate memory files of each agent with Cognee, a shared organizational memory layer. Built tool integrations with Nango and Composio, and helped move them to PicoClaw, an agent runtime in Go.",
      "Slurp AI: Owned the Microsoft Teams integration end to end on the Microsoft Bot Framework, for this Kluff product that answers code repository questions in Slack and Microsoft Teams.",
      "Daintree (SiteOrigin): Owned the Linux and Windows platforms for this open-source Electron app that runs artificial intelligence coding agents side by side. Filed 73 bug reports on native modules, packaging and code signing, and opened 15 pull requests (10 merged).",
      "MachineCert (LogMeOnce): Tested the Go backend and its host agent on Ubuntu and Windows before launch, and reported weak points in agent configuration and certificate discovery with proposed fixes.",
      "Software Factory Platform: Ran artificial intelligence coding agents on a live operations platform and resolved more than 1,000 tickets, checking every change against the app, the git diffs and the data. Fixed recurring issues at the root cause and found the causes of 32 failing release tests.",
      "Legal Document Suite: Turned the pain points of lawyers into user journeys, and delivered the product design and user experience as the product engineer.",
    ],
    links: [
      { name: "Kluff", url: "https://kluff.com" },
      { name: "Slurp AI", url: "https://slurpai.com/engineering" },
      { name: "Daintree", url: "https://daintree.org" },
      { name: "MachineCert", url: "https://machinecert.com" },
    ],
  },
  {
    title: "Tech Lead",
    org: "Emeelan Private Limited",
    when: "Oct 2023 – Dec 2025 · Bengaluru, India",
    points: [
      "Led the architectural design and development of an innovative API test automation platform, leveraging AI to automatically generate and evaluate test cases from uploaded Swagger specifications. Generated test cases for a full specification in minutes instead of weeks, and made API test writing approximately 3–5 times faster, including review.",
      "Engineered a comprehensive testing ecosystem incorporating performance testing automation through k6, OWASP security testing and test data generation, with real-time monitoring and analytics using ELK stack and InfluxDB.",
      "Architected and implemented a full-stack solution using Python, Flask, PostgreSQL, and Electron, ensuring seamless integration between back-end services and front-end applications.",
      "Developed advanced AI evaluation systems using GPT models and methods like RAG and custom prompt engineering to provide automated test case quality and coverage feedback.",
      "Designed and implemented a scalable cloud infrastructure utilizing AWS S3 for efficient storage and data management, supporting enterprise-level testing requirements.",
      "Built a modern content management system for AUT using Strapi and Refine frameworks, enabling efficient platform administration and user management.",
      "Established and maintained the technical roadmap while leading development initiatives, demonstrating both technical expertise and strategic leadership abilities.",
    ],
  },
  {
    title: "Lead Software Development Engineer",
    org: "HPH Technology LLP",
    when: "Oct 2023 – Mar 2024 · Bengaluru, India",
    points: [
      "Collaborated with cross-functional teams, including UX designers and stakeholders, to define project requirements and deliver user-friendly solutions.",
      "Managed a team of three interns, coordinated project milestones, and ensured timely delivery.",
      "Led the integration of client systems with DigiLocker, streamlining document management processes and enhancing user convenience.",
      "Contributed to developing a Learning Management System (LMS) for HPH. Designed the schema for the LMS to optimize data organization and management and worked on client-side logic.",
      "On the server side, utilized Strapi to develop robust backend services, ensuring a comprehensive and efficient end-to-end solution.",
    ],
  },
  {
    title: "Student Mentor",
    org: "Microverse Inc.",
    when: "Jun 2023 – Jan 2024 · San Francisco, CA (Remote)",
    points: [
      "Mentored junior web developers, providing technical support through code reviews at a YC-backed startup.",
      "Proposed improvements to code organization to improve code quality and overall performance.",
    ],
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
    </>
  );
}
