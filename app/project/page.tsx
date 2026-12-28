"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { GanttHost } from "@/components/gantt/GanttHost";
import { useRegisters } from "@/components/AppShell";
import { today } from "@/lib/data";
import { calculateSchedule, isoDay, percentOf, taskGanttItems, type Row } from "@/lib/schedule";

function Project() {
  const code = useSearchParams().get("code") ?? "";
  const { projects, tasks, baselines } = useRegisters();
  const project = projects.find((p) => p["Project Code"] === code);
  const view = useMemo(() => {
    const own = tasks.filter((t) => t["Project Code"] === code);
    const { schedule, error } = calculateSchedule(own, today());
    const saved = baselines.filter((b) => b["Project Code"] === code)
      .sort((a, b) => String(a["Captured At"]).localeCompare(String(b["Captured At"])));
    const latest = saved.at(-1)?.["Baseline ID"];
    const baseline = new Map<string, Row>(saved.filter((b) => b["Baseline ID"] === latest).map((b) => [b["Task ID"], b]));
    return { own, schedule, error, gantt: { items: error ? [] : taskGanttItems(own, schedule, baseline) } };
  }, [code, tasks, baselines]);

  const back = <Link className="secondary back" href="/projects">← Back to all projects</Link>;
  if (!project) return <>{back}<p className="note">That project was not found.</p></>;

  const { own, schedule, error, gantt } = view;
  const all = [...schedule.values()];
  const metrics = [
    ["Tasks", String(own.length)],
    ["Completion", `${(own.length ? own.reduce((s, t) => s + percentOf(t), 0) / own.length : 0).toFixed(0)}%`],
    ["Forecast finish", all.length ? isoDay(Math.max(...all.map((s) => s.finish))) : "—"],
    ["Critical tasks", String(all.filter((s) => s.critical).length)],
  ];
  return (
    <>
      <PageHeader eyebrow="Planning & Controls" title={project["Project Name"]} icon="📅"
        description={`${code} · ${project["Status"]} · Manager: ${project["Project Manager"] || "Not assigned"}`} />
      {back}
      <div className="metrics">
        {metrics.map(([label, value]) => <div key={label} className="metric"><small>{label}</small><b>{value}</b></div>)}
      </div>
      <h2>Schedule overview</h2>
      {error ? <p className="alert">{error}</p>
        : own.length ? <GanttHost chart="tasks" data={gantt} />
        : <p className="note">No tasks yet.</p>}
    </>
  );
}

export default function Page() {
  return <Suspense><Project /></Suspense>;
}
