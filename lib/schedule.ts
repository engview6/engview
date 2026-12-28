// Port of the scheduling rules in project_management.py. Dates are handled as whole day numbers.
export type Row = Record<string, string>;
export type Dependency = { task_id: string; type: "FS" | "SS" | "FF" | "SF"; lag: number };
export type Scheduled = { start: number; finish: number; duration: number; float: number; critical: boolean };

const RELATIONSHIPS = ["FS", "SS", "FF", "SF"];

export function toDay(value: string | undefined): number | null {
  const m = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})/.exec(value ?? "");
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : null;
}
export const isoDay = (day: number) => new Date(day * 864e5).toISOString().slice(0, 10);

export function parseDependencies(value: string): Dependency[] {
  try {
    const parsed = value ? JSON.parse(value) : [];
    if (Array.isArray(parsed)) {
      return parsed.filter((d) => d && typeof d === "object" && d.task_id).map((d) => ({
        task_id: String(d.task_id),
        type: RELATIONSHIPS.includes(d.type) ? d.type : "FS",
        lag: Number.isFinite(Number(d.lag)) ? Math.trunc(Number(d.lag)) : 0,
      }));
    }
  } catch { /* older comma-separated form, handled below */ }
  return String(value ?? "").split(",").map((x) => x.trim()).filter(Boolean)
    .map((task_id) => ({ task_id, type: "FS" as const, lag: 0 }));
}

export function percentOf(task: Row): number {
  const n = Number(task["Percent Complete"] || 0);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
}

export function duration(task: Row): number {
  const n = Number(task["Duration Days"] || 1);
  return Number.isFinite(n) ? Math.max(1, Math.trunc(n)) : 1;
}

/** Calendar-day schedule with FS/SS/FF/SF links and lag, plus the critical path. */
export function calculateSchedule(tasks: Row[], today: number): { schedule: Map<string, Scheduled>; error: string | null } {
  const schedule = new Map<string, Scheduled>();
  if (!tasks.length) return { schedule, error: null };
  const records = new Map(tasks.map((t) => [t["Task ID"], t]));
  const ids = [...records.keys()];
  const deps = new Map<string, Dependency[]>();
  const successors = new Map<string, { id: string; type: string; lag: number }[]>(ids.map((id) => [id, []]));
  const indegree = new Map(ids.map((id) => [id, 0]));

  for (const [id, task] of records) {
    const valid = parseDependencies(task["Dependencies"]).filter((d) => records.has(d.task_id) && d.task_id !== id);
    deps.set(id, valid);
    for (const d of valid) {
      successors.get(d.task_id)!.push({ id, type: d.type, lag: d.lag });
      indegree.set(id, indegree.get(id)! + 1);
    }
  }
  const order = ids.filter((id) => indegree.get(id) === 0);
  for (let i = 0; i < order.length; i++) {
    for (const s of successors.get(order[i])!) {
      indegree.set(s.id, indegree.get(s.id)! - 1);
      if (indegree.get(s.id) === 0) order.push(s.id);
    }
  }
  if (order.length !== records.size) {
    return { schedule, error: "A dependency cycle exists. Review predecessor links before calculating the schedule." };
  }

  const manual = new Map(ids.map((id) => [id, toDay(records.get(id)!["Planned Start"]) ?? today]));
  const projectStart = Math.min(...manual.values());
  const dur = new Map(ids.map((id) => [id, duration(records.get(id)!)]));
  const es = new Map<string, number>();
  for (const id of order) {
    const constraints = [manual.get(id)! - projectStart];
    for (const d of deps.get(id)!) {
      const p = es.get(d.task_id);
      if (p === undefined) continue;
      const pd = dur.get(d.task_id)!, sd = dur.get(id)!;
      constraints.push(d.type === "FS" ? p + pd + d.lag : d.type === "SS" ? p + d.lag
        : d.type === "FF" ? p + pd - sd + d.lag : p + d.lag - sd + 1);
    }
    es.set(id, Math.max(...constraints));
  }
  const projectFinish = Math.max(...ids.map((id) => es.get(id)! + dur.get(id)! - 1));
  const ls = new Map<string, number>();
  for (const id of [...order].reverse()) {
    let latest = projectFinish - dur.get(id)! + 1;
    for (const s of successors.get(id)!) {
      const sd = dur.get(s.id)!, pd = dur.get(id)!, l = ls.get(s.id)!;
      latest = Math.min(latest, s.type === "FS" ? l - pd - s.lag : s.type === "SS" ? l - s.lag
        : s.type === "FF" ? l + sd - pd - s.lag : l + sd - s.lag - 1);
    }
    ls.set(id, latest);
  }
  for (const id of ids) {
    const d = dur.get(id)!, start = projectStart + es.get(id)!, float = ls.get(id)! - es.get(id)!;
    schedule.set(id, { start, finish: start + d - 1, duration: d, float, critical: float === 0 });
  }
  return { schedule, error: null };
}

/** Rows of one project's Gantt chart. */
export function taskGanttItems(tasks: Row[], schedule: Map<string, Scheduled>, baseline: Map<string, Row>) {
  const byId = new Map(tasks.map((t) => [t["Task ID"], t]));
  const parentOf = (t: Row) => (t["Parent Task ID"] ?? "").trim();
  const parents = new Set(tasks.map(parentOf).filter(Boolean));
  const topGroup = (start: string) => {
    let id = start;
    const seen = new Set<string>();
    while (!seen.has(id)) {
      seen.add(id);
      const parent = parentOf(byId.get(id)!);
      if (!byId.has(parent)) break;
      id = parent;
    }
    return parents.has(id) ? byId.get(id)!["Task Name"] : "Tasks";
  };
  const ordered = [...byId.keys()].sort((a, b) => {
    const x = schedule.get(a)!, y = schedule.get(b)!;
    return x.start - y.start || x.finish - y.finish;
  });
  return ordered.map((id) => {
    const task = byId.get(id)!, calc = schedule.get(id)!, base = baseline.get(id);
    const pct = percentOf(task);
    const done = pct >= 100 || !!(task["Actual Finish"] ?? "").trim();
    const bs = toDay(base?.["Baseline Start"]), bf = toDay(base?.["Baseline Finish"]);
    return {
      id, title: task["Task Name"], start: isoDay(calc.start), end: isoDay(calc.finish), group: topGroup(id),
      pct: done ? 100 : Math.round(pct), done, ms: task["Is Milestone"] === "Yes", crit: calc.critical,
      started: !!(task["Actual Start"] ?? "").trim(),
      pre: parseDependencies(task["Dependencies"]).map((d) => ({ id: d.task_id, type: d.type, lag: d.lag })),
      note: task["Notes"] ?? "", base_start: bs === null ? "" : isoDay(bs), base_end: bf === null ? "" : isoDay(bf),
    };
  });
}

/** One timeline row per project. Red: overdue. Amber: more than 20 points behind plan. Green: otherwise. */
export function timelineRows(projects: Row[], tasks: Row[], today: number) {
  return projects.filter((p) => p["Status"] !== "Cancelled").map((project) => {
    const own = tasks.filter((t) => t["Project Code"] === project["Project Code"]);
    const name = project["Project Name"], status = project["Status"];
    if (!own.length) return { name, note: `${status} · No tasks yet`, empty: "No tasks yet" };
    const { schedule, error } = calculateSchedule(own, today);
    if (error) return { name, note: `${status} · Check task dependencies`, empty: "Schedule cannot be calculated" };
    let due = 0, overdue = 0, total = 0;
    for (const task of own) {
      const pct = status === "Completed" || (task["Actual Finish"] ?? "").trim() ? 100 : percentOf(task);
      total += pct;
      const finish = schedule.get(task["Task ID"])!.finish;
      if (finish <= today) due++;
      if (finish < today && pct < 100) overdue++;
    }
    const done = total / own.length, planned = (100 * due) / own.length;
    const all = [...schedule.values()];
    return {
      name,
      note: `${status} · ${done.toFixed(0)}% done of ${planned.toFixed(0)}% planned` + (overdue ? ` · ${overdue} overdue` : ""),
      status: overdue ? "late" : planned - done > 20 ? "risk" : "on",
      done: Math.round(done), planned: Math.round(planned),
      start: isoDay(Math.min(...all.map((s) => s.start))), end: isoDay(Math.max(...all.map((s) => s.finish))),
    };
  });
}
