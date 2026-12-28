"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PAGES } from "@/lib/pages";

// one line drawing per page, in the order of PAGES
const ICONS = [
  "M4 11 12 4l8 7M6 10v10h12V10M10 20v-5h4v5",
  "M7 3h7l4 4v14H7zM14 3v4h4M9.5 14l2 2 4-4",
  "M4 21V9l5 3V9l5 3V4h6v17zM8 17h1M13 17h1",
  "M12 21v-8M12 13C7 13 5 10 5 6c4 0 7 2 7 7ZM12 11c0-4 3-6 7-6 0 4-3 6-7 6Z",
  "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h5M11 17h5",
  "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  "M12 4l2.4 5 5.6.7-4 3.9 1 5.4-5-2.7-5 2.7 1-5.4-4-3.9 5.6-.7z",
  "M3 7h18v11H3zM3 11h18M7 15h4",
  "M5 20V11M12 20V5M19 20v-6M3 20h18",
  "M9 4h6v3H9zM9 5H6v16h12V5h-3M9 12h6M9 16h4",
];

export function Sidebar() {
  const path = usePathname();
  return (
    <>
      <Link href="/" className="logo" aria-label="EngView home">EV</Link>
      <nav aria-label="Pages">
        {PAGES.map(([name, href], i) => {
          const on = href === "/" ? path === "/" : path.startsWith(href) || (href === "/projects" && path.startsWith("/project"));
          return (
            <Link key={href} href={href} aria-current={on ? "page" : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[i]} /></svg>
              <span>{name}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
