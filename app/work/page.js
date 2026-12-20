import { pageMeta } from "../../lib/og";
import { itemList } from "../../lib/schema";

export const metadata = pageMeta("/work.html", 'Work by Devendra Mulewa, Software Engineer and Builder', 'Selected work by Devendra Mulewa, a software engineer. See developer tools, AI products, API tooling, QA and cross-platform apps, and a healthcare web app.');

const items = [
  "AI Operator, Confidential Client",
  "Pre-Release QA, Confidential Client",
  { name: "Daintree", url: "https://daintree.org" },
  { name: "Kluff", url: "https://kluff.com" },
  { name: "Slurp AI", url: "https://slurpai.com/engineering" },
  { name: "Bruno", url: "https://www.usebruno.com" },
  { name: "NOWAQ - AI-enabled Quality Assurance Solution", url: "https://app.storylane.io/share/qzhsnafqdmor" },
  { name: "Doctor Appointment Platform", url: "https://appointment.motherlandhospital.com/" },
];

export default function Page() {
  return (
    <>
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList("/work.html", "Work", items)) }} />
<section id="work-items" aria-labelledby="work-heading">
                <h1 id="work-heading" className="page-head">Work</h1>
                <div className="work-item">
                    <div className="work-item-data">
                        <p className="thing-date">Contract · Oct – Nov 2026</p>
                        <h2>AI Operator, Confidential Client</h2>
                        <p>
                            I ran AI coding agents on a live operations platform for service businesses. I checked every change against the live app, git diffs and data. I fixed root causes instead of clearing tickets by hand.
                        </p>
                        <ul className="work-tags" aria-label="AI Operator, Confidential Client tags">
                            <li>AI Coding Agents</li>
                            <li>Root-Cause Fixes</li>
                            <li>PostgreSQL</li>
                            <li>JavaScript</li>
                            <li>Python</li>
                        </ul>
                    </div>
                </div>
                <div className="work-item">
                    <div className="work-item-data">
                        <p className="thing-date">Contract · Aug – Sep 2026</p>
                        <h2>Pre-Release QA, Confidential Client</h2>
                        <p>
                            I tested a Go and PostgreSQL backend product and its host agent on Ubuntu and Windows before launch. I delivered a structured test report on the blocking issues.
                        </p>
                        <ul className="work-tags" aria-label="Pre-Release QA, Confidential Client tags">
                            <li>QA</li>
                            <li>Go</li>
                            <li>PostgreSQL</li>
                            <li>Ubuntu</li>
                            <li>Windows</li>
                        </ul>
                    </div>
                </div>
                <div className="work-item">
                    <div className="work-item-data">
                        <p className="thing-date">QA &amp; Cross-Platform Engineer · Mar – Jun 2026</p>
                        <h2>Daintree
                        </h2>
                        <p>
                            A desktop habitat for parallel AI coding agents. Run Claude Code, Codex, and more agent CLIs side by side, each in its own Git worktree, with a review-first workflow.
                        </p>
                        <p>
                            I owned Windows and Ubuntu support for a macOS-first app. I filed 73 bug reports and opened 15 pull requests, 10 of them merged.
                        </p>
                        <ul className="work-tags" aria-label="Daintree tags">
                            <li>Electron App</li>
                            <li>AI agents</li>
                            <li>Developer tools</li>
                            <li>Open source</li>
                            <li>Worktrees</li>
                            <li>Git</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://daintree.org" target="_blank" rel="noopener noreferrer">
                                Official website
                            </a>
                            <a href="https://github.com/daintreehq/daintree" target="_blank" rel="noopener noreferrer">
                                GitHub · 86 stars
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item">
                    <div className="work-item-data">
                        <p className="thing-date">Full-Stack Developer · Feb – Jun 2026</p>
                        <h2>Kluff
                        </h2>
                        <p>
                            A collaborative workspace where employees and AI agents share context, build on each other's work, and contribute to a growing organizational memory.
                        </p>
                        <p>
                            I added Cognee as the shared memory layer for the AI agents. I also built third-party tool integrations with Nango and Composio.
                        </p>
                        <ul className="work-tags" aria-label="Kluff tags">
                            <li>Organizational Memory</li>
                            <li>AI Agents</li>
                            <li>Agentic Collaboration</li>
                            <li>AI Workflows</li>
                            <li>Agentic Memory System</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://kluff.com" target="_blank" rel="noopener noreferrer">
                                Official website
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item">
                    <div className="work-item-data">
                        <p className="thing-date">Full-Stack Developer · Feb – Jun 2026</p>
                        <h2>Slurp AI
                        </h2>
                        <p>
                            An AI agent that helps teams understand their project repositories by answering codebase questions directly in Slack or Microsoft Teams.
                        </p>
                        <p>
                            I owned the Microsoft Teams integration, built on the Microsoft Bot Framework.
                        </p>
                        <ul className="work-tags" aria-label="Slurp AI tags">
                            <li>Slack Bot</li>
                            <li>AI Agents</li>
                            <li>Retrieval Augmented Generative AI</li>
                            <li>Agentic Collaboration</li>
                            <li>Microsoft Teams Bot</li>
                            <li>Agentic Memory System</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://slurpai.com/engineering" target="_blank" rel="noopener noreferrer">
                                Official website
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item">
                    <div className="work-item-data">
                        <p className="thing-date">Software Development Engineer II · 2025</p>
                        <h2>Bruno
                        </h2>
                        <p>
                            Opensource IDE For Exploring and Testing API's (lightweight alternative to Postman/Insomnia)
                        </p>
                        <p>
                            I built the autocompletion API for test scripts and the first MVP of the VS Code extension. I also fixed the secret-manager integrations for AWS, Azure and HashiCorp Vault.
                        </p>
                        <ul className="work-tags" aria-label="Bruno tags">
                            <li>Electron App</li>
                            <li>API Client</li>
                            <li>Developer tools</li>
                            <li>Open source</li>
                            <li>Git Native</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://www.usebruno.com" target="_blank" rel="noopener noreferrer">
                                Official website
                            </a>
                            <a href="https://github.com/usebruno/bruno" target="_blank" rel="noopener noreferrer">
                                GitHub · 48.4k stars
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item">
                    <div className="work-item-data">
                        <p className="thing-date">Lead Engineer · Oct 2023 – Mar 2025</p>
                        <h2>NOWAQ - AI-enabled Quality Assurance Solution
                        </h2>
                        <p>
                            An AI-assisted API testing desktop app. It has an extensive report matrix and an intelligent API test system.
                        </p>
                        <p>
                            I co-developed it from April 2024. It is a fork of Bruno with test-case generation from OpenAPI specs using a local Llama 3 model, plus OWASP security tests and k6 performance tests.
                        </p>
                        <ul className="work-tags" aria-label="AI-enabled Quality Assurance Solution tags">
                            <li>LLM Inference</li>
                            <li>Quality Assurance</li>
                            <li>Electron App</li>
                            <li>OWASP</li>
                            <li>Performance Testing</li>
                            <li>Agentic Test Generation and Evaluation</li>
                            <li>API Workflow &amp; E2E testing</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://app.storylane.io/share/qzhsnafqdmor" target="_blank" rel="noopener noreferrer">
                                Live demo
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item">
                    <div className="work-item-data">
                        <p className="thing-date">Freelance Developer · Co-developed</p>
                        <h2>Doctor Appointment Platform
                        </h2>
                        <p>
                            A platform for scheduling doctor appointments at Motherland Hospital.
                        </p>
                        <p>
                            I worked on the single-page app, the scheduling system and the database schema.
                        </p>
                        <ul className="work-tags" aria-label="Hospital Appointment Platform tags">
                            <li>Web Application</li>
                            <li>SPA</li>
                            <li>Database & Schema Design</li>
                            <li>Appointment & Scheduling System</li>
                            <li>HealthCare</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://appointment.motherlandhospital.com/" target="_blank" rel="noopener noreferrer">
                                Official website
                            </a>
                        </p>
                    </div>
                </div>
            </section>
            <p className="archive-link">
                <a href="archive.html">View older projects in the archive</a>
            </p>
    </>
  );
}
