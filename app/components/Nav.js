"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ensureSession, getToken } from "../../lib/api.js";

const links = [
  { href: "/", label: "Home", path: "/" },
  { href: "/work.html", label: "Work", path: "/work" },
  { href: "/gems.html", label: "Gems", path: "/gems" },
  { href: "/things.html", label: "Things", path: "/things" },
  { href: "/books.html", label: "Books", path: "/books" },
];

const resume = { href: "https://drive.google.com/file/d/1UA_P0h3RzOFDW6-6Bz0_c33vS2OEr2xJ/view?usp=sharing", label: "Resume" };

const ownerLinks = [
  { href: "/write.html", label: "Write", path: "/write" },
  { href: "/board.html", label: "Board", path: "/board" },
  { href: "/upload.html", label: "Upload", path: "/upload" },
];

export default function Nav() {
  const pathname = usePathname().replace(/\.html$/, "");
  const [owner, setOwner] = useState(false);

  useEffect(() => {
    const sync = () => {
      const token = getToken();
      setOwner(Boolean(token));
      if (token) ensureSession(token);
    };
    sync();
    window.addEventListener("gems-auth", sync);
    return () => window.removeEventListener("gems-auth", sync);
  }, []);

  return (
    <nav aria-label="Main navigation">
      <ul>
        {(owner ? [...links, ...ownerLinks] : links).map(({ href, label, path }) => (
          <li key={href}>
            <a href={href} aria-current={pathname === path ? "page" : undefined}>
              {label}
            </a>
          </li>
        ))}
        <li>
          <a href={resume.href} target="_blank" rel="noopener noreferrer">
            {resume.label}
          </a>
        </li>
      </ul>
    </nav>
  );
}
