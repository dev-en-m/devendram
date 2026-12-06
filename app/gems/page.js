import Saved from "./Saved";
import { listPublicBookmarks } from "../../lib/api.js";
import { pageMeta } from "../../lib/og";

export const metadata = pageMeta("/gems.html", 'Gems: Saved Links by Devendra Mulewa, Software Engineer', 'Small, useful corners of the internet worth keeping close. Devendra Mulewa, a software engineer, saves the tools, pages, and posts he finds useful here.');

export default async function Page() {
  const initial = await listPublicBookmarks();
  return (
    <>
<h1 className="page-head">Gems</h1>
            <p>Small, useful corners of the internet worth keeping close.</p>
            <section className="gems-section" aria-labelledby="resources-heading">
            <h2 id="resources-heading" className="visually-hidden">Resources</h2>
            <ul>
                <li>
                    <a href="https://www.youtube.com/playlist?list=PLui3EUkuMTPgZcV0QhQrOcwMPcBCcd_Q1" target="_blank" rel="noopener noreferrer">
                        Backend From first principles
                    </a>
                </li>
                <li>
                    <a href="https://freedium-mirror.cfd/" target="_blank" rel="noopener noreferrer">
                        FreeMedium Mirror
                    </a>
                </li>
                <li>
                    <a href="https://nextwork.ai/" target="_blank" rel="noopener noreferrer">
                        Nextwork AI
                    </a>
                </li>
                <li>
                    <a href="https://paths.grasp.study/" target="_blank" rel="noopener noreferrer">
                        Grasp Study Paths
                    </a>
                </li>
                <li>
                    <a href="https://www.youtube.com/@AutoManus" target="_blank" rel="noopener noreferrer">
                        AutoManus
                    </a>
                </li>
                <li>
                    <a href="https://www.helloanoop.com/" target="_blank" rel="noopener noreferrer">
                        Hello Anoop
                    </a>
                </li>
                <li>
                    <a href="https://arpitbhayani.me" target="_blank" rel="noopener noreferrer">
                        Arpit Bhayani
                    </a>
                </li>
                <li>
                    <a href="https://www.youtube.com/watch?v=P4JIbqIZEH0&list=PLLhBy6YSIT0DjPC-a9j-Alz21GHOjzrVe" target="_blank" rel="noopener noreferrer">
                        Scaler Pod
                    </a>
                </li>
            </ul>
            </section>
      <Saved initial={initial} />
    </>
  );
}
