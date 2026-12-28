"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { GanttHost } from "@/components/gantt/GanttHost";
import { useData, useStore, Waiting } from "@/components/AppShell";
import { Danger, Expander, Form, Metrics, Table, Tabs, type Field, type Values } from "@/components/ui";
import { calculateSchedule, duration, isoDay, parseDependencies, percentOf, taskGanttItems, toDay, type Row, type Scheduled } from "@/lib/schedule";
import { nextCode, stamp, today, todayIso } from "@/lib/data";
import { recordChange } from "@/lib/changes";
import { exportExcel } from "@/lib/excel";

const RELATIONS = [
  { value: "FS", label: "Finish to Start (FS)" }, { value: "SS", label: "Start to Start (SS)" },
  { value: "FF", label: "Finish to Finish (FF)" }, { value: "SF", label: "Start to Finish (SF)" },
];
const dependencyText = (value: string) =>
  parseDependencies(value).map((d) => `${d.task_id} ${d.type}${d.lag ? ` ${d.lag > 0 ? "+" : ""}${d.lag}d` : ""}`).join(", ") || "—";

function nextWbs(tasks: Row[], parentId: string) {
  const parent = tasks.find((t) => t["Task ID"] === parentId);
  if (parent) return `${parent["WBS"]}.${tasks.filter((t) => t["Parent Task ID"] === parentId).length + 1}`;
  return String(tasks.filter((t) => !t["Parent Task ID"]).length + 1);
}

function taskFields(tasks: Row[], task?: Row): Field[] {
  const others = tasks.filter((t) => t["Task ID"] !== task?.["Task ID"]).map((t) => ({ value: t["Task ID"], label: `${t["WBS"]} · ${t["Task Name"]}` }));
  const deps = task ? parseDependencies(task["Dependencies"]) : [];
  const list: Field[] = [
    { name: "name", label: "Task name", value: task?.["Task Name"], wide: true, placeholder: "e.g. Obtain land lease approval" },
    { name: "parent", label: "Parent task", type: "select", value: task?.["Parent Task ID"], options: [{ value: "", label: "No parent — main task" }, ...others] },
    { name: "start", label: "Earliest planned start", type: "date", value: task?.["Planned Start"] || todayIso() },
    { name: "duration", label: "Duration (calendar days)", type: "number", value: task ? String(duration(task)) : "5" },
    { name: "predecessors", label: "Predecessor task(s) — Ctrl-click for several", type: "multiselect", options: others, value: deps.map((d) => d.task_id).join("|") },
    { name: "relation", label: "Relationship for selected predecessors", type: "select", options: RELATIONS, value: deps[0]?.type ?? "FS" },
    { name: "lag", label: "Lag / lead (calendar days)", type: "number", value: String(deps[0]?.lag ?? 0) },
  ];
  if (task) list.push(
    { name: "actualStart", label: "Actual start (optional)", type: "date", value: task["Actual Start"] },
    { name: "actualFinish", label: "Actual finish (optional)", type: "date", value: task["Actual Finish"] },
    { name: "percent", label: "Percent complete", type: "number", value: String(Math.round(percentOf(task))) },
  );
  list.push(
    { name: "milestone", label: "Mark as milestone", type: "checkbox", value: task?.["Is Milestone"] },
    { name: "notes", label: "Notes", type: "textarea", value: task?.["Notes"] },
  );
  return list;
}

function taskFromValues(v: Values) {
  if (!v.text.name) throw new Error("Enter a task name.");
  if (v.text.parent && v.list.predecessors.includes(v.text.parent)) throw new Error("A task cannot be both its own parent and predecessor.");
  const days = Math.trunc(Number(v.text.duration));
  if (!v.text.milestone && !(days >= 1 && days <= 3650)) throw new Error("Duration must be between 1 and 3650 days.");
  const lag = Math.trunc(Number(v.text.lag || 0));
  return {
    "Task Name": v.text.name, "Parent Task ID": v.text.parent, "Planned Start": v.text.start || todayIso(),
    "Duration Days": v.text.milestone ? "1" : String(days),
    "Dependencies": JSON.stringify(v.list.predecessors.map((id) => ({ task_id: id, type: v.text.relation, lag }))),
    "Is Milestone": v.text.milestone ? "Yes" : "No", "Notes": v.text.notes,
  };
}

function Tasks({ code, own, schedule }: { code: string; own: Row[]; schedule: Map<string, Scheduled> }) {
  const store = useStore();
  const [chosen, setChosen] = useState("");
  const task = own.find((t) => t["Task ID"] === chosen) ?? own[0];

  async function add(v: Values) {
    const values = taskFromValues(v);
    let row: Row = {};
    await store.update("tasks", (rows) => {
      const mine = rows.filter((t) => t["Project Code"] === code);
      row = {
        "Task ID": nextCode(rows, "Task ID", "TSK"), "Project Code": code, "WBS": nextWbs(mine, values["Parent Task ID"]), ...values,
        "Actual Start": "", "Actual Finish": "", "Percent Complete": "0", "Created At": stamp(), "Updated At": stamp(),
      };
      return [...rows, row];
    });
    await recordChange(store, code, row["Task ID"], "Task created", row);
  }

  async function save(id: string, v: Values) {
    const values = taskFromValues(v);
    const percent = Number(v.text.percent || 0);
    if (!(percent >= 0 && percent <= 100)) throw new Error("Percent complete must be between 0 and 100.");
    let before: Row = {}, after: Row = {};
    await store.update("tasks", (rows) => {
      const i = rows.findIndex((t) => t["Task ID"] === id);
      if (i < 0) throw new Error("This task no longer exists.");
      before = rows[i];
      after = rows[i] = { ...rows[i], ...values, "Actual Start": v.text.actualStart, "Actual Finish": v.text.actualFinish, "Percent Complete": String(Math.round(percent)), "Updated At": stamp() };
      return rows;
    });
    await recordChange(store, code, id, "Task updated", { before, after });
  }

  async function remove(t: Row) {
    const id = t["Task ID"];
    await store.update("tasks", (rows) => {
      const mine = rows.filter((r) => r["Project Code"] === code && r["Task ID"] !== id);
      const after = mine.filter((r) => parseDependencies(r["Dependencies"]).some((d) => d.task_id === id)).map((r) => r["Task ID"]);
      if (after.length) throw new Error(`This task is a predecessor for: ${after.join(", ")}. Remove those links first.`);
      const children = mine.filter((r) => r["Parent Task ID"] === id).map((r) => r["Task ID"]);
      if (children.length) throw new Error(`This task has subtasks: ${children.join(", ")}. Reassign or delete them first.`);
      return rows.filter((r) => r["Task ID"] !== id);
    });
    setChosen("");
    await recordChange(store, code, id, "Task deleted", t);
  }

  const date = (day?: number) => (day === undefined ? "" : isoDay(day));
  return (
    <>
      <h2>Tasks, subtasks and dependencies</h2>
      <Expander title="➕ Add task / subtask" open={!own.length}><Form fields={taskFields(own)} submit="Add task" onSave={add} /></Expander>
      <Table rows={own} empty="No tasks yet. Add your first task above." columns={[
        { label: "Task ID", get: (t) => t["Task ID"] }, { label: "WBS", get: (t) => t["WBS"] }, { label: "Task", get: (t) => t["Task Name"] },
        { label: "Parent", get: (t) => t["Parent Task ID"] || "—" }, { label: "Days", num: true, get: duration },
        { label: "Planned start", get: (t) => t["Planned Start"] },
        { label: "Scheduled start", get: (t) => date(schedule.get(t["Task ID"])?.start) },
        { label: "Scheduled finish", get: (t) => date(schedule.get(t["Task ID"])?.finish) },
        { label: "Predecessors", get: (t) => dependencyText(t["Dependencies"]) },
        { label: "Actual start", get: (t) => t["Actual Start"] || "—" }, { label: "Actual finish", get: (t) => t["Actual Finish"] || "—" },
        { label: "Complete %", num: true, get: percentOf },
        { label: "Critical", get: (t) => (schedule.get(t["Task ID"])?.critical ? "Yes" : "No") },
      ]} />
      {task && (
        <Expander title="✏️ Edit / delete a task">
          <label><span>Select task</span>
            <select value={task["Task ID"]} onChange={(e) => setChosen(e.target.value)}>
              {own.map((t) => <option key={t["Task ID"]} value={t["Task ID"]}>{t["WBS"]} · {t["Task Name"]}</option>)}
            </select>
          </label>
          <Form key={JSON.stringify(task)} fields={taskFields(own, task)} submit="Save task changes" onSave={(v) => save(task["Task ID"], v)}
            extra={<Danger label="Delete task" question={`Delete ${task["Task Name"]}?`} run={() => remove(task)} />} />
        </Expander>
      )}
    </>
  );
}

function Baseline({ code, own, schedule, error, saved, latest }: {
  code: string; own: Row[]; schedule: Map<string, Scheduled>; error: string | null; saved: Row[]; latest: Row[];
}) {
  const store = useStore();
  const versions = [...new Map(saved.map((b) => [b["Baseline ID"], b])).values()].reverse();

  async function save(v: Values) {
    if (!v.text.name) throw new Error("Enter a baseline name.");
    if (!v.text.confirm) throw new Error("Confirm that you want to create a new baseline version.");
    let id = "";
    const captured = stamp();
    await store.update("baselines", (rows) => {
      id = nextCode(rows, "Baseline ID", "BL");
      return [...rows, ...own.map((t) => {
        const s = schedule.get(t["Task ID"])!;
        return {
          "Baseline ID": id, "Project Code": code, "Baseline Name": v.text.name, "Captured At": captured,
          "Task ID": t["Task ID"], "WBS": t["WBS"], "Task Name": t["Task Name"], "Baseline Start": isoDay(s.start),
          "Baseline Finish": isoDay(s.finish), "Baseline Duration": String(s.duration), "Baseline Predecessors": dependencyText(t["Dependencies"]),
        };
      })];
    });
    await recordChange(store, code, "", "Baseline saved", { "Baseline ID": id, "Baseline Name": v.text.name, "Task count": own.length, "Captured At": captured });
  }

  return (
    <>
      <h2>Baseline management</h2>
      <p>A baseline stores a snapshot of the calculated schedule. Later changes to tasks do not change the saved snapshot.</p>
      {latest.length ? <p className="good">Current baseline: {latest[0]["Baseline Name"]} ({latest[0]["Baseline ID"]})</p> : <p className="note">No baseline has been saved for this project yet.</p>}
      {!!latest.length && <Table rows={latest} columns={["WBS", "Task Name", "Baseline Start", "Baseline Finish", "Baseline Duration"].map((c) => ({ label: c, get: (r: Row) => r[c] }))} />}
      {!own.length ? <p className="note">Add at least one task before saving a baseline.</p>
        : error ? <p className="alert">Resolve dependency cycles before saving a baseline.</p>
        : <Form submit="📌 Save current schedule as baseline" onSave={save} fields={[
            { name: "name", label: "Baseline name", value: `Approved Baseline ${todayIso()}`, wide: true },
            { name: "confirm", label: "I understand this creates a new baseline version and keeps previous versions.", type: "checkbox" },
          ]} />}
      {!!versions.length && (
        <Expander title="View previous baseline versions">
          <Table rows={versions} columns={[
            { label: "Baseline ID", get: (b) => b["Baseline ID"] }, { label: "Name", get: (b) => b["Baseline Name"] },
            { label: "Captured at", get: (b) => b["Captured At"] },
            { label: "Task count", num: true, get: (b) => saved.filter((x) => x["Baseline ID"] === b["Baseline ID"]).length },
          ]} />
        </Expander>
      )}
    </>
  );
}

function Project() {
  const code = useSearchParams().get("code") ?? "";
  const { data, error: loadError } = useData("projects", "tasks", "baselines", "changes");
  const [exportError, setExportError] = useState("");
  const back = <Link className="secondary back" href="/projects">← Back to all projects</Link>;
  if (!data) return <Waiting error={loadError} />;
  const project = data.projects.find((p) => p["Project Code"] === code);
  if (!project) return <>{back}<p className="note">That project was not found.</p></>;

  const own = data.tasks.filter((t) => t["Project Code"] === code);
  const { schedule, error } = calculateSchedule(own, today());
  const saved = data.baselines.filter((b) => b["Project Code"] === code).sort((a, b) => a["Captured At"].localeCompare(b["Captured At"]));
  const latest = saved.filter((b) => b["Baseline ID"] === saved.at(-1)?.["Baseline ID"]);
  const lookup = new Map<string, Row>(latest.map((b) => [b["Task ID"], b]));
  const log = data.changes.filter((c) => c["Project Code"] === code).sort((a, b) => b["Timestamp"].localeCompare(a["Timestamp"]));
  const all = [...schedule.values()];

  const variance = error ? [] : own.map((t) => {
    const s = schedule.get(t["Task ID"])!, b = lookup.get(t["Task ID"]);
    const bs = toDay(b?.["Baseline Start"]), bf = toDay(b?.["Baseline Finish"]);
    return {
      "WBS": t["WBS"], "Task": t["Task Name"], "Baseline Start": bs === null ? "" : isoDay(bs), "Current Start": isoDay(s.start),
      "Start Variance (days)": bs === null ? "" : String(s.start - bs), "Baseline Finish": bf === null ? "" : isoDay(bf),
      "Current Finish": isoDay(s.finish), "Finish Variance (days)": bf === null ? "" : String(s.finish - bf),
      "Complete %": t["Percent Complete"], "Critical": s.critical ? "Yes" : "No",
    } as Row;
  });

  function download() {
    const rows = own.map((t) => {
      const s = schedule.get(t["Task ID"])!, b = lookup.get(t["Task ID"]);
      return {
        "Task ID": t["Task ID"], "WBS": t["WBS"], "Task Name": t["Task Name"], "Parent Task ID": t["Parent Task ID"],
        "Duration (days)": String(duration(t)), "Entered Planned Start": t["Planned Start"], "Calculated Current Start": isoDay(s.start),
        "Calculated Current Finish": isoDay(s.finish), "Baseline Start": b?.["Baseline Start"] ?? "", "Baseline Finish": b?.["Baseline Finish"] ?? "",
        "Predecessors": dependencyText(t["Dependencies"]), "Actual Start": t["Actual Start"], "Actual Finish": t["Actual Finish"],
        "Percent Complete": t["Percent Complete"], "Critical Path": s.critical ? "Yes" : "No", "Schedule Float (days)": String(s.float),
        "Milestone": t["Is Milestone"], "Notes": t["Notes"],
      } as Row;
    });
    const name = project!["Project Name"].replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || code;
    exportExcel(`${name}_Project_Schedule.xlsx`, [["Project Summary", [project!]], ["Task Schedule", rows], ["Latest Baseline", latest], ["Change Log", log]])
      .catch((e: Error) => setExportError(e.message));
  }

  return (
    <>
      <PageHeader eyebrow="Planning & Controls" title={project["Project Name"]} icon="📅"
        description={`${code} · ${project["Status"]} · Manager: ${project["Project Manager"] || "Not assigned"}`} />
      {back}
      {error && <p className="alert">{error}</p>}
      <Metrics items={[
        ["Tasks", own.length],
        ["Completion", `${(own.length ? own.reduce((s, t) => s + percentOf(t), 0) / own.length : 0).toFixed(0)}%`],
        ["Forecast finish", all.length ? isoDay(Math.max(...all.map((s) => s.finish))) : "—"],
        ["Critical tasks", all.filter((s) => s.critical).length],
      ]} />
      <Tabs tabs={[
        ["📊 Gantt Chart", () => (
          <>
            <h2>Schedule overview</h2>
            <p className="note">Click a task for its details. Dates, progress and links are edited in Tasks & Dependencies.</p>
            {!own.length ? <p className="note">Add tasks in the Tasks & Dependencies tab to build the Gantt chart.</p>
              : error ? <p className="alert">The Gantt chart cannot be calculated until the dependency cycle is corrected.</p>
              : <>
                  <GanttHost chart="tasks" data={{ items: taskGanttItems(own, schedule, lookup) }} />
                  <Expander title="View schedule variance table">
                    <Table rows={variance} columns={Object.keys(variance[0]).map((c) => ({ label: c, get: (r: Row) => r[c] }))} />
                  </Expander>
                </>}
          </>
        )],
        ["📋 Tasks & Dependencies", () => <Tasks code={code} own={own} schedule={schedule} />],
        ["🎯 Baseline", () => <Baseline code={code} own={own} schedule={schedule} error={error} saved={saved} latest={latest} />],
        ["🕘 Change History", () => (
          <>
            <h2>Project change history</h2>
            <p className="note">Project and task edits, deletions, and baseline snapshots are logged automatically.</p>
            <Table rows={log} empty="No changes have been logged yet." columns={["Timestamp", "Event", "Task ID", "Details"].map((c) => ({ label: c, get: (r: Row) => <span style={{ wordBreak: "break-word" }}>{r[c]}</span> }))} />
          </>
        )],
      ]} />
      <Expander title="📤 Export project schedule to Excel">
        <p>Exports project summary, task schedule, latest baseline and change log to an Excel workbook.</p>
        {error ? <p className="alert">Correct dependency cycles before exporting the calculated schedule.</p>
          : <button type="button" className="primary" onClick={download}>Download Excel workbook</button>}
        {exportError && <p className="alert">{exportError}</p>}
      </Expander>
    </>
  );
}

export default function Page() {
  return <Suspense><Project /></Suspense>;
}
