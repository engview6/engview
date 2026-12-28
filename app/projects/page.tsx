"use client";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { GanttHost } from "@/components/gantt/GanttHost";
import { useData, useStore, Waiting } from "@/components/AppShell";
import { Expander, Form, Danger, type Field, type Values } from "@/components/ui";
import { calculateSchedule, isoDay, percentOf, timelineRows, type Row } from "@/lib/schedule";
import { nextCode, stamp, today, todayIso } from "@/lib/data";
import { recordChange } from "@/lib/changes";

const STATUSES = ["Planning", "Not Started", "In Progress", "On Hold", "Completed", "Cancelled"];

const fields = (p?: Row): Field[] => [
  { name: "name", label: "Project name", value: p?.["Project Name"], placeholder: "e.g. Agarwood Distillation Facility" },
  { name: "manager", label: "Project manager / responsible person", value: p?.["Project Manager"] },
  { name: "start", label: "Target project start", type: "date", value: p?.["Project Start"] || todayIso() },
  { name: "status", label: "Status", type: "select", options: STATUSES, value: p?.["Status"] },
  { name: "description", label: "Project description / scope", type: "textarea", value: p?.["Description"] },
];
const fromValues = (v: Values) => ({
  "Project Name": v.text.name, "Project Manager": v.text.manager, "Project Start": v.text.start,
  "Status": v.text.status, "Description": v.text.description,
});
const sameName = (rows: Row[], name: string, except = "") =>
  rows.some((r) => r["Project Name"].toLowerCase() === name.toLowerCase() && r["Project Code"] !== except);

export default function Projects() {
  const store = useStore();
  const { data, error } = useData("projects", "tasks", "baselines", "changes");
  if (!data) return <Waiting error={error} />;
  const { projects, tasks } = data;
  const now = today();

  async function create(v: Values) {
    if (!v.text.name) throw new Error("Enter a project name.");
    let row: Row = {};
    await store.update("projects", (rows) => {
      if (sameName(rows, v.text.name)) throw new Error("A project with this name already exists.");
      row = { "Project Code": nextCode(rows, "Project Code", "PRJ"), ...fromValues(v), "Created At": stamp() };
      return [...rows, row];
    });
    await recordChange(store, row["Project Code"], "", "Project created", row);
  }

  async function edit(code: string, v: Values) {
    if (!v.text.name) throw new Error("Project name is required.");
    let before: Row = {}, after: Row = {};
    await store.update("projects", (rows) => {
      if (sameName(rows, v.text.name, code)) throw new Error("Another project already has this name.");
      const i = rows.findIndex((r) => r["Project Code"] === code);
      if (i < 0) throw new Error("This project no longer exists.");
      before = rows[i];
      after = rows[i] = { ...rows[i], ...fromValues(v) };
      return rows;
    });
    await recordChange(store, code, "", "Project updated", { before, after });
  }

  async function remove(p: Row) {
    const code = p["Project Code"];
    if (tasks.some((t) => t["Project Code"] === code)) throw new Error("This project has tasks. Delete its tasks first, or keep the project to preserve its schedule history.");
    await store.update("projects", (rows) => rows.filter((r) => r["Project Code"] !== code));
    await recordChange(store, code, "", "Project deleted", p);
  }

  return (
    <>
      <PageHeader eyebrow="Planning & Controls" title="Project Management" icon="📅"
        description="Manage project schedules, dependencies, baselines, actual progress and critical paths." />
      <GanttHost chart="timeline" data={{ rows: timelineRows(projects, tasks, now) }} />
      <h2>Projects</h2>
      <Expander title="➕ Create a project"><Form fields={fields()} submit="Create project" onSave={create} /></Expander>
      {!projects.length && <p className="note">No projects created yet. Create a project to start building a Gantt chart.</p>}
      <div className="two">
        {projects.map((p) => {
          const code = p["Project Code"];
          const own = tasks.filter((t) => t["Project Code"] === code);
          const finishes = [...calculateSchedule(own, now).schedule.values()].map((s) => s.finish);
          const average = own.length ? own.reduce((sum, t) => sum + percentOf(t), 0) / own.length : 0;
          return (
            <div key={code}>
              <article className="project-box">
                <small>{code} · {p["Status"]}</small>
                <h3>{p["Project Name"]}</h3>
                <div>Manager: {p["Project Manager"] || "Not assigned"}</div>
                <div>Tasks: {own.length} · Average completion: {average.toFixed(0)}%</div>
                <div>Forecast finish: {finishes.length ? isoDay(Math.max(...finishes)) : "Not scheduled"}</div>
                <Link className="secondary" href={`/project?code=${encodeURIComponent(code)}`}>Open project · {p["Project Name"]}</Link>
              </article>
              <Expander title={`Edit / delete · ${p["Project Name"]}`}>
                <Form key={JSON.stringify(p)} fields={fields(p)} submit="Save changes" onSave={(v) => edit(code, v)}
                  extra={<Danger label="Delete project" question={`Delete ${code}?`} run={() => remove(p)} />} />
              </Expander>
            </div>
          );
        })}
      </div>
    </>
  );
}
