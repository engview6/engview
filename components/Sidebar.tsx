"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PAGES } from "@/lib/pages";

export function Sidebar() {
  const path = usePathname();
  return (
    <>
      <div className="sidebar-brand">
        <div className="logo">EV</div>
        <div><b>EngView</b><small>Engineering Division</small></div>
      </div>
      <div className="section-label">Workspace</div>
      <nav>
        {PAGES.map(([name, href]) => {
          const on = href === "/" ? path === "/" : path.startsWith(href) || (href === "/projects" && path.startsWith("/project"));
          return <Link key={href} href={href} aria-current={on ? "page" : undefined}>{name}</Link>;
        })}
      </nav>
    </>
  );
}
