"use client";
import Link from "next/link";
import { useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { GanttHost } from "@/components/gantt/GanttHost";
import { useRegisters } from "@/components/AppShell";
import { today } from "@/lib/data";
import { calculateSchedule, isoDay, percentOf, timelineRows } from "@/lib/schedule";

export default function Projects() {
  const { projects, tasks } = useRegisters();
  const now = today();
  const timeline = useMemo(() => ({ rows: timelineRows(projects, tasks, now) }), [projects, tasks, now]);
  return (
    <>
      <PageHeader eyebrow="Planning & Controls" title="Project Management" icon="📅"
        description="Manage project schedules, dependencies, baselines, actual progress and critical paths." />
      <GanttHost chart="timeline" data={timeline} />
      <h2>Projects</h2>
      <div className="cards">
        {projects.map((p) => {
          const own = tasks.filter((t) => t["Project Code"] === p["Project Code"]);
          const finishes = [...calculateSchedule(own, now).schedule.values()].map((s) => s.finish);
          const average = own.length ? own.reduce((sum, t) => sum + percentOf(t), 0) / own.length : 0;
          return (
            <article key={p["Project Code"]} className="project-box">
              <small>{p["Project Code"]} · {p["Status"]}</small>
              <h3>{p["Project Name"]}</h3>
              <div>Manager: {p["Project Manager"] || "Not assigned"}</div>
              <div>Tasks: {own.length} · Average completion: {average.toFixed(0)}%</div>
              <div>Forecast finish: {finishes.length ? isoDay(Math.max(...finishes)) : "—"}</div>
              <Link className="secondary" href={`/project?code=${encodeURIComponent(p["Project Code"])}`}>Open project · {p["Project Name"]}</Link>
            </article>
          );
        })}
      </div>
      {!projects.length && <p className="note">No projects yet.</p>}
      <p className="note">View only for now. Adding and editing projects is still done in the current app.</p>
    </>
  );
}
