"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/work.html", label: "Work", path: "/work" },
  { href: "/gems.html", label: "Gems", path: "/gems" },
  { href: "/things.html", label: "Things", path: "/things" },
];

export default function Nav() {
  const pathname = usePathname().replace(/\.html$/, "");
  return (
    <nav aria-label="Main navigation">
      <ul>
        {links.map(({ href, label, path }) => (
          <li key={href}>
            <Link href={href} aria-current={pathname === path ? "page" : undefined}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
