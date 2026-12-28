"use client";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useData, Waiting } from "@/components/AppShell";
import { Bars } from "@/components/charts";
import { Table } from "@/components/ui";

const GROUPS = ["All", "Pending", "Approved", "Ongoing", "Completed"] as const;
const GROUP: Record<string, string> = {
  "Pending": "Pending", "On Approval": "Pending", "Approval Pending": "Pending", "Planning": "Pending", "Not Started": "Pending",
  "Approved": "Approved", "In Progress": "Ongoing", "Completed": "Completed",
};

export default function Dashboard() {
  const { data, error } = useData("estateProjects", "approvals", "phases", "projects");
  const [group, setGroup] = useState<string>("All");
  const [search, setSearch] = useState("");
  if (!data) return <Waiting error={error} />;

  const records = [
    ...data.estateProjects.map((r) => ({ name: r["Project Name"], section: "Estate Projects", status: r["Status"], href: "/estate-projects" })),
    ...data.approvals.map((r) => ({ name: r["Project Name"], section: "Estate Approvals", status: r["Status"], href: "/estate-approvals" })),
    ...data.phases.map((r) => ({ name: r["Phase Name"], section: "Berry Project", status: r["Status"], href: "/berry-project" })),
    ...data.projects.map((r) => ({ name: r["Project Name"], section: "Project Management", status: r["Status"], href: `/project?code=${encodeURIComponent(r["Project Code"])}` })),
  ];
  const inGroup = (status: string, g: string) => g === "All" || GROUP[status] === g;
  const shown = records.filter((r) => inGroup(r.status, group) && r.name.toLowerCase().includes(search.trim().toLowerCase()));
  const sections = ["Estate Projects", "Estate Approvals", "Berry Project", "Project Management"];

  return (
    <>
      <PageHeader eyebrow="Engineering Division" title="Engineering Dashboard" icon="EV"
        description="A single view of engineering approvals, projects, budgets and investments." />
      <div className="tiles">
        {GROUPS.map((g) => (
          <button type="button" key={g} aria-pressed={g === group} onClick={() => setGroup(g)}>
            {g === "All" ? "Total" : g}<b>{records.filter((r) => inGroup(r.status, g)).length}</b>
          </button>
        ))}
      </div>
      <h2>{group === "All" ? "By section" : `${group} by section`}</h2>
      <Bars rows={sections.map((s) => ({ label: s, value: records.filter((r) => r.section === s && inGroup(r.status, group)).length }))} format={String} />
      <h2>Projects and requests</h2>
      <label><span>Search</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name of project or request..." /></label>
      <Table rows={shown} empty="Nothing matches." columns={[
        { label: "Name", get: (r) => <Link href={r.href}>{r.name}</Link> }, { label: "Section", get: (r) => r.section },
        { label: "Status", get: (r) => <span className="pill">{r.status}</span> },
      ]} />
    </>
  );
}
