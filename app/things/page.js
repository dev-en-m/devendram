import { pageMeta } from "../../lib/og";
import { itemList } from "../../lib/schema";

export const metadata = pageMeta("/things.html", 'Things Built by Devendra Mulewa, Software Engineer', 'Things built and explored by Devendra Mulewa, a software engineer. See AI and RAG tools, workflow automation, deploy kits, and open source side projects.');

const items = ["User Core", "Loop", "Deploy Kit", "Lead Flow", "Profile RAG", "Career RAG", "LLM Judge Harness", "pls", "Interests Filter for X"];

export default function Page() {
  return (
    <>
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList("/things.html", "Things", items)) }} />
<section id="work-items" aria-labelledby="things-heading">
                <h1 id="things-heading" className="page-head">Things</h1>
                <div className="work-item thing-card">
                    <div className="work-item-data">
                        <p className="thing-date"><time dateTime="2026-08-05">August 5, 2026</time></p>
                        <h2>User Core</h2>
                        <p>
                            A FastAPI service for practising observability and load testing, with Clerk auth, traces, metrics, and k6 scenarios.
                        </p>
                        <ul className="work-tags" aria-label="User Core tags">
                            <li>FastAPI</li>
                            <li>SQLAlchemy</li>
                            <li>PostgreSQL</li>
                            <li>Clerk</li>
                            <li>Prometheus</li>
                            <li>Grafana</li>
                            <li>OpenTelemetry</li>
                            <li>Jaeger</li>
                            <li>k6</li>
                            <li>Docker</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://github.com/dev-en-m/user-core" target="_blank" rel="noopener noreferrer">
                                GitHub
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item thing-card">
                    <div className="work-item-data">
                        <p className="thing-date"><time dateTime="2026-02-20">February 20, 2026</time></p>
                        <h2>Loop</h2>
                        <p>
                            YouTube Shorts, but only tech content. It turns your subscriptions into a Shorts player and a video list, with a FastAPI and SQLite backend.
                        </p>
                        <ul className="work-tags" aria-label="Loop tags">
                            <li>YouTube Data API</li>
                            <li>FastAPI</li>
                            <li>SQLite</li>
                            <li>Python</li>
                            <li>JavaScript</li>
                            <li>Docker</li>
                            <li>Content Curation</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://loop.devendram.com" target="_blank" rel="noopener noreferrer">
                                Live site
                            </a>
                            <a href="https://github.com/dev-en-m/loop" target="_blank" rel="noopener noreferrer">
                                GitHub
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item thing-card">
                    <div className="work-item-data">
                        <p className="thing-date"><time dateTime="2026-10">October 2026</time></p>
                        <h2>Deploy Kit</h2>
                        <p>
                            A kit to host many Docker projects on one small server. It has a bootstrap script, nginx with automatic HTTPS, shared Postgres and Redis, and push-to-deploy with GitHub Actions.
                        </p>
                        <ul className="work-tags" aria-label="Deploy Kit tags">
                            <li>Bash</li>
                            <li>Docker Compose</li>
                            <li>nginx</li>
                            <li>certbot</li>
                            <li>GitHub Actions</li>
                            <li>GHCR</li>
                            <li>AWS</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://github.com/dev-en-m/deployment-kit" target="_blank" rel="noopener noreferrer">
                                GitHub
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item thing-card">
                    <div className="work-item-data">
                        <p className="thing-date"><time dateTime="2026-11">November 2026</time></p>
                        <h2>Lead Flow</h2>
                        <p>
                            Lead automation for a small business. Seven n8n workflows take web-form leads into HubSpot and a Google Sheet, send follow-up emails that stop when the lead replies, and show it all in a React dashboard.
                        </p>
                        <ul className="work-tags" aria-label="Lead Flow tags">
                            <li>n8n</li>
                            <li>PostgreSQL</li>
                            <li>HubSpot</li>
                            <li>Google Sheets</li>
                            <li>Gmail</li>
                            <li>Node.js</li>
                            <li>React</li>
                            <li>Docker</li>
                        </ul>
                    </div>
                </div>
                <div className="work-item thing-card">
                    <div className="work-item-data">
                        <p className="thing-date"><time dateTime="2026-07-15">July 15, 2026</time></p>
                        <h2>Profile RAG</h2>
                        <p>
                            A chat app that answers questions from uploaded text or Markdown profiles, using ChromaDB and a local Ollama model.
                        </p>
                        <ul className="work-tags" aria-label="Profile RAG tags">
                            <li>RAG</li>
                            <li>FastAPI</li>
                            <li>ChromaDB</li>
                            <li>Ollama</li>
                            <li>nomic-embed-text</li>
                            <li>qwen2.5:0.5b</li>
                            <li>React</li>
                            <li>Vite</li>
                            <li>JavaScript</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://github.com/dev-en-m/profile-rag" target="_blank" rel="noopener noreferrer">
                                GitHub
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item thing-card">
                    <div className="work-item-data">
                        <p className="thing-date"><time dateTime="2026-07-20">July 20, 2026</time></p>
                        <h2>Career RAG</h2>
                        <p>
                            A local RAG app that reads CVs, recommends jobs, and explains each match with Ollama models.
                        </p>
                        <ul className="work-tags" aria-label="Career RAG tags">
                            <li>RAG</li>
                            <li>Python</li>
                            <li>Streamlit</li>
                            <li>Ollama</li>
                            <li>nomic-embed-text</li>
                            <li>qwen2.5:0.5b</li>
                            <li>Pydantic</li>
                            <li>Docker</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://github.com/dev-en-m/career-rag" target="_blank" rel="noopener noreferrer">
                                GitHub
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item thing-card">
                    <div className="work-item-data">
                        <p className="thing-date"><time dateTime="2026-07-29">July 29, 2026</time></p>
                        <h2>LLM Judge Harness</h2>
                        <p>
                            A small harness that checks if an agent answers correctly and calls the right tools, using an LLM as judge.
                        </p>
                        <ul className="work-tags" aria-label="LLM Judge Harness tags">
                            <li>LLM Evaluation</li>
                            <li>LangChain</li>
                            <li>Ollama</li>
                            <li>Streamlit</li>
                            <li>Python</li>
                            <li>Tool Calling</li>
                            <li>LLM-as-Judge</li>
                            <li>qwen3.5:4b</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://github.com/dev-en-m/special-octa-harness" target="_blank" rel="noopener noreferrer">
                                GitHub
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item thing-card">
                    <div className="work-item-data">
                        <p className="thing-date"><time dateTime="2026-08-05">August 5, 2026</time></p>
                        <h2>pls</h2>
                        <p>
                            A CLI that turns a plain-English request into one shell command. It prints the command, warns about risky ones, and never runs them.
                        </p>
                        <ul className="work-tags" aria-label="pls tags">
                            <li>Node.js</li>
                            <li>JavaScript</li>
                            <li>CLI</li>
                            <li>OpenAI</li>
                            <li>npm</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://github.com/dev-en-m/pls" target="_blank" rel="noopener noreferrer">
                                GitHub
                            </a>
                        </p>
                    </div>
                </div>
                <div className="work-item thing-card">
                    <div className="work-item-data">
                        <p className="thing-date"><time dateTime="2026-10">October 2026</time></p>
                        <h2>Interests Filter for X</h2>
                        <p>
                            A Chrome extension that hides home-timeline posts that do not match your interest list. All data stays local.
                        </p>
                        <ul className="work-tags" aria-label="Interests Filter for X tags">
                            <li>Chrome Extension</li>
                            <li>JavaScript</li>
                            <li>Privacy</li>
                        </ul>
                        <p className="work-links">
                            <a href="https://github.com/dev-en-m/x-interests-filter" target="_blank" rel="noopener noreferrer">
                                GitHub
                            </a>
                        </p>
                    </div>
                </div>
            </section>
    </>
  );
}
