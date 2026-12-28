"use client";
import Link from "next/link";
import { useState } from "react";
import { useData, Waiting } from "@/components/AppShell";
import { Donut } from "@/components/charts";
import { money, num, today } from "@/lib/data";
import { totals } from "@/lib/estate";
import { timelineRows, toDay } from "@/lib/schedule";

type State = "late" | "wait" | "track" | "done";
const STATES: [State, string, string][] = [["late", "Late", "!"], ["wait", "Waiting", "…"], ["track", "On track", "→"], ["done", "Done", "✓"]];
type Item = { name: string; detail: string; state: State; age: number; href: string };

export default function Dashboard() {
  const { data, error } = useData("approvals", "estateProjects", "estateLines", "phases", "berryLines", "awards", "projects", "tasks");
  const [picked, setPicked] = useState<State | "">("");
  if (!data) return <Waiting error={error} />;
  const now = today();
  const items: Item[] = [];

  for (const r of data.approvals) {
    if (r["Status"] === "Terminated") continue;
    const received = toDay(r["Date Received"]);
    const age = r["Status"] === "Approved" || received === null ? 0 : now - received;
    const state: State = r["Status"] === "Approved" ? "done" : age > 14 ? "late" : "wait";
    items.push({ name: r["Project Name"], state, age, href: "/estate-approvals",
      detail: `${r["Estate"]} · approval ${r["Status"].toLowerCase()}${age ? ` · ${age} days` : ""}` });
  }
  for (const p of data.estateProjects) {
    if (p["Status"] === "Terminated") continue;
    const t = totals(p["Code"], data.estateLines), approved = num(p["Approved Budget"]);
    const over = approved > 0 && t.revised > approved;
    const state: State = p["Status"] === "Completed" ? "done" : over ? "late" : p["Status"] === "In Progress" ? "track" : "wait";
    items.push({ name: p["Project Name"], state, age: 0, href: "/estate-projects",
      detail: `${p["Estate"]} · ${state === "late" ? `over budget by Rs. ${money(t.revised - approved)}` : p["Status"].toLowerCase()}` });
  }
  for (const p of data.phases) {
    const planned = data.berryLines.filter((l) => l["Phase Code"] === p["Phase Code"]).reduce((s, l) => s + num(l["Budgeted Amount"]), 0);
    const awarded = data.awards.filter((a) => a["Phase Code"] === p["Phase Code"]).reduce((s, a) => s + num(a["Awarded Amount"]), 0);
    const state: State = p["Status"] === "Completed" ? "done" : awarded > planned ? "late" : ["Approved", "In Progress"].includes(p["Status"]) ? "track" : "wait";
    items.push({ name: p["Phase Name"], state, age: 0, href: "/berry-project",
      detail: `Berry · ${state === "late" ? "awards above the line budget" : p["Status"].toLowerCase()}` });
  }
  // timelineRows leaves out cancelled projects and keeps the order of the rest
  const live = data.projects.filter((p) => p["Status"] !== "Cancelled");
  timelineRows(data.projects, data.tasks, now).forEach((row, i) => {
    const p = live[i];
    const status = "status" in row ? row.status : "";
    const state: State = p["Status"] === "Completed" ? "done" : status === "late" || status === "risk" ? "late" : status === "on" ? "track" : "wait";
    items.push({ name: row.name, state, age: 0, href: `/project?code=${encodeURIComponent(p["Project Code"])}`, detail: row.note });
  });

  const order: Record<State, number> = { late: 0, wait: 1, track: 2, done: 3 };
  const queue = items.filter((i) => (picked ? i.state === picked : i.state === "late" || i.state === "wait"))
    .sort((a, b) => order[a.state] - order[b.state] || b.age - a.age);
  const needing = items.filter((i) => i.state === "late" || i.state === "wait").length;

  const estateBudget = data.estateProjects.reduce((s, p) => s + num(p["Approved Budget"]), 0);
  const estateAwarded = data.estateProjects.reduce((s, p) => s + totals(p["Code"], data.estateLines).awarded, 0);
  const berryBudget = data.berryLines.reduce((s, l) => s + num(l["Budgeted Amount"]), 0);
  const berryAwarded = data.awards.reduce((s, a) => s + num(a["Awarded Amount"]), 0);
  const approvalsValue = data.approvals.filter((r) => r["Status"] === "Approved").reduce((s, r) => s + num(r["Approved Amount"]), 0);
  const slices = ([["Estate projects", estateBudget], ["Berry", berryBudget], ["Estate approvals", approvalsValue]] as [string, number][]).filter(([, v]) => v > 0);
  const meters: [string, number, number][] = [["Estate projects awarded", estateAwarded, estateBudget], ["Berry awarded", berryAwarded, berryBudget]];

  return (
    <>
      <h1>{needing ? `${needing} ${needing === 1 ? "item needs" : "items need"} you` : "Nothing is waiting on you"}</h1>
      <div className="status-tiles">
        {STATES.map(([key, label]) => (
          <button type="button" key={key} className={key} aria-pressed={picked === key} onClick={() => setPicked(picked === key ? "" : key)}>
            {label}<b>{items.filter((i) => i.state === key).length}</b>
          </button>
        ))}
      </div>
      <div className="desk">
        <section className="card">
          <h2>{picked ? STATES.find((s) => s[0] === picked)![1] : "Your queue"}</h2>
          {!queue.length ? <p className="note">Nothing here.</p> : (
            <ul className="queue">
              {queue.map((i, n) => (
                <li key={n}>
                  <span className={`mark ${i.state}`} title={STATES.find((s) => s[0] === i.state)![1]}>{STATES.find((s) => s[0] === i.state)![2]}</span>
                  <span><b>{i.name}</b><small>{i.detail}</small></span>
                  <Link className="secondary small" href={i.href}>Open</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <h2>Budget by area</h2>
          {slices.length ? <Donut slices={slices} format={(v) => `Rs. ${money(v)}`} /> : <p className="note">No budgets recorded yet.</p>}
          {meters.map(([label, used, total]) => {
            const pct = total ? (used / total) * 100 : 0;
            return (
              <div className="meter" key={label}>{label}: {total ? `${pct.toFixed(0)}%` : "no budget yet"}
                <div><i className={pct > 100 ? "over" : ""} style={{ width: `${Math.min(pct, 100)}%` }} /></div>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
