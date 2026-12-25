"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SiteName() {
  const Tag = usePathname() === "/" ? "h1" : "p";
  return (
    <Tag className="site-name">
      <Link href="/">Devendra Mulewa</Link>
    </Tag>
  );
}
