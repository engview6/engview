"use client";
import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useData, useStore, Waiting } from "@/components/AppShell";
import { Danger, Expander, Files, Form, Metrics, Modal, Table, Tabs, type Field, type Values } from "@/components/ui";
import { Donut } from "@/components/charts";
import { ESTATES, PROJECT_TYPES } from "@/lib/lists";
import { money, num, parseAmount, todayIso } from "@/lib/data";
import { fileList, type Store } from "@/lib/store";
import { awarded, awardsOf, lineFiles, revised, totals, withAwards, type Award } from "@/lib/estate";
import type { Row } from "@/lib/schedule";

const STATUSES = ["Planning", "In Progress", "Completed", "On Hold", "Terminated"];
const MODULE = "Estate Projects" as const;
const yes = (v: string) => (v ? "✓" : "—");

/** Deleting old files must not stop a record change that has already been saved. */
async function discard(store: Store, refs: string[]) {
  for (const ref of new Set(refs)) await store.remove(ref).catch(() => {});
}
async function uploadAll(store: Store, files: File[], prefix: string) {
  const saved: string[] = [];
  for (const f of files) saved.push(await store.upload(MODULE, prefix, f));
  return saved;
}
const list = (files: string[]) => (files.length ? JSON.stringify(files) : "");

const budgetOf = (text: string, what = "approved budget") => {
  const n = parseAmount(text);
  if (n === null || n <= 0) throw new Error(`Enter a valid ${what} amount. You can use commas, e.g. 131,777,778.`);
  return n;
};
const optional = (text: string) => parseAmount(text) ?? 0;
const shown = (v: string | undefined) => (num(v) ? money(num(v)) : "");

const lineFields = (l?: Row): Field[] => [
  { name: "no", label: "Line No.", value: l?.["Line No"], placeholder: "e.g. 01" },
  { name: "item", label: "Line Item / Description", value: l?.["Line Item"], placeholder: "e.g. CTC Machine" },
  { name: "budget", label: "Budget Amount", value: shown(l?.["Budget Amount"]), placeholder: "e.g. 45,000,000" },
  { name: "additional", label: "Additional", value: shown(l?.["Additional"]), placeholder: "e.g. 2,000,000" },
  { name: "variations", label: "Variations", value: shown(l?.["Variations"]), placeholder: "e.g. 1,500,000" },
  { name: "notes", label: "Line Notes", type: "textarea", value: l?.["Notes"] },
  { name: "approval", label: "📄 Approval / Supporting Files (select multiple)", type: "files" },
  { name: "board", label: "📑 Board Approval / Award Files (select multiple)", type: "files" },
  ...(l ? [{ name: "removeDocs", label: "Remove all existing line-item documents before saving new uploads", type: "checkbox" } as Field] : []),
];

function Awards({ line, onSave, onClose }: { line: Row; onSave: (a: Award[]) => Promise<void>; onClose: () => void }) {
  const [rows, setRows] = useState(() => awardsOf(line).map((a) => ({ ...a, Amount: a.Amount ? money(a.Amount) : "" })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = (i: number, key: string, value: string) => setRows(rows.map((r, j) => (i === j ? { ...r, [key]: value } : r)));

  async function save() {
    const clean: Award[] = [];
    try {
      rows.forEach((r, i) => {
        if (!r.Supplier.trim() && !r["Date Awarded"] && !r.Remarks && !r.Amount) return;
        const amount = parseAmount(r.Amount);
        if (!r.Supplier.trim()) throw new Error(`Entry ${i + 1}: enter a supplier / contractor.`);
        if (amount === null || amount <= 0) throw new Error(`Entry ${i + 1}: enter an award amount greater than zero.`);
        clean.push({ ...r, Supplier: r.Supplier.trim(), Amount: amount });
      });
      setBusy(true); setError("");
      await onSave(clean);
      onClose();
    } catch (e) {
      setError((e as Error).message); setBusy(false);
    }
  }

  return (
    <Modal title={`${line["Project Code"]} · Line ${line["Line No"]} · ${line["Line Item"]}`} onClose={onClose}>
      <p>Enter one row for each supplier award.</p>
      {rows.map((r, i) => (
        <div className="fields award" key={i}>
          <label><span>Supplier / Contractor</span><input value={r.Supplier} onChange={(e) => change(i, "Supplier", e.target.value)} /></label>
          <label><span>Date Awarded</span><input value={r["Date Awarded"]} placeholder="e.g. 2026-12-03" onChange={(e) => change(i, "Date Awarded", e.target.value)} /></label>
          <label><span>Award Amount</span><input value={r.Amount} onChange={(e) => change(i, "Amount", e.target.value)} /></label>
          <label><span>Remarks</span><input value={r.Remarks} onChange={(e) => change(i, "Remarks", e.target.value)} /></label>
          <button type="button" className="danger small" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Remove row</button>
        </div>
      ))}
      <button type="button" className="secondary" onClick={() => setRows([...rows, { Supplier: "", "Date Awarded": "", Amount: "", Remarks: "" }])}>＋ Add supplier</button>
      <Metrics items={[["Total Supplier Awards", money(rows.reduce((s, r) => s + num(r.Amount), 0))], ["Award Entries", rows.length]]} />
      <div className="actions">
        <button type="button" className="primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "💾 Save Supplier Awards"}</button>
        {error && <span className="bad">{error}</span>}
      </div>
    </Modal>
  );
}

function Budget({ projects, lines, code, setCode }: { projects: Row[]; lines: Row[]; code: string; setCode: (c: string) => void }) {
  const store = useStore();
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState(-1);
  const [dialog, setDialog] = useState<"" | "awards" | "edit">("");
  if (!projects.length) return <p className="note">Create a project first.</p>;

  const label = (p: Row) => `${p["Code"]} | ${p["Estate"]} | ${p["Project Name"]}`;
  const options = projects.filter((p) => label(p).toLowerCase().includes(search.trim().toLowerCase()));
  const project = options.find((p) => p["Code"] === code) ?? options[0];
  const searchBox = <label><span>🔎 Search project</span><input value={search} placeholder="Type project name, code or estate..." onChange={(e) => setSearch(e.target.value)} /></label>;
  if (!project) return <>{searchBox}<p className="alert">No projects match your search.</p></>;

  const id = project["Code"];
  const own = lines.filter((l) => l["Project Code"] === id);
  const line = own[picked];
  const t = totals(id, lines);
  const approved = num(project["Approved Budget"]);
  const unallocated = approved - t.revised;
  const used = approved ? (t.revised / approved) * 100 : 0;
  const committed = approved ? (t.awarded / approved) * 100 : 0;
  const slices = own.map((l) => [l["Line Item"], revised(l)] as [string, number]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const chart = slices.length > 8 ? [...slices.slice(0, 7), ["Other line items", slices.slice(7).reduce((s, [, v]) => s + v, 0)] as [string, number]] : slices;

  // a line has no ID of its own, so it is matched on the values it had when it was opened
  const index = (rows: Row[], l: Row) => {
    const i = rows.findIndex((r) => r["Project Code"] === l["Project Code"] && r["Line No"] === l["Line No"] && r["Line Item"] === l["Line Item"]);
    if (i < 0) throw new Error("The selected line item could not be found. Refresh and try again.");
    return i;
  };
  const changeLine = (l: Row, change: (r: Row) => Row) =>
    store.update("estateLines", (rows) => { const i = index(rows, l); rows[i] = change(rows[i]); return rows; });

  async function saveProject(v: Values) {
    const budget = budgetOf(v.text.budget);
    if (!v.text.name) throw new Error("Project name cannot be blank.");
    const uploads: Row = {};
    if (v.files.approval[0]) uploads["Approval File"] = await store.upload(MODULE, `${id}_Approval`, v.files.approval[0]);
    if (v.files.board[0]) uploads["Board Approval File"] = await store.upload(MODULE, `${id}_BoardApproval`, v.files.board[0]);
    await store.update("estateProjects", (rows) => rows.map((r) => (r["Code"] === id ? {
      ...r, "Project Name": v.text.name, "Project Type": v.text.type, "Status": v.text.status, "Special Approval Ref": v.text.ref,
      "Approved Budget": String(budget), "Notes": v.text.notes, ...uploads,
    } : r)));
  }

  async function addLine(v: Values) {
    if (!v.text.item) throw new Error("Enter the line item description.");
    const budget = budgetOf(v.text.budget, "budget");
    const no = v.text.no || String(own.length + 1).padStart(2, "0");
    const approval = await uploadAll(store, v.files.approval, `${id}_Line${no}_Approval`);
    const board = await uploadAll(store, v.files.board, `${id}_Line${no}_Board`);
    await store.update("estateLines", (rows) => [...rows, {
      "Project Code": id, "Line No": no, "Line Item": v.text.item, "Budget Amount": String(budget),
      "Additional": String(optional(v.text.additional)), "Variations": String(optional(v.text.variations)), "Awarded Amount": "0",
      "Awarded To": "", "Awards": "", "Notes": v.text.notes, "Approval File": approval[0] ?? "", "Board Approval File": board[0] ?? "",
      "Approval Files": list(approval), "Board Approval Files": list(board),
    }]);
  }

  async function editLine(v: Values) {
    if (!v.text.no) throw new Error("Line No. cannot be blank.");
    if (!v.text.item) throw new Error("Line item description cannot be blank.");
    const budget = budgetOf(v.text.budget, "budget");
    const old = [...lineFiles(line, "Approval"), ...lineFiles(line, "Board Approval")];
    const keep = !v.text.removeDocs;
    const approval = [...(keep ? lineFiles(line, "Approval") : []), ...await uploadAll(store, v.files.approval, `${id}_Line${v.text.no}_Approval`)];
    const board = [...(keep ? lineFiles(line, "Board Approval") : []), ...await uploadAll(store, v.files.board, `${id}_Line${v.text.no}_Board`)];
    await changeLine(line, (r) => withAwards({
      ...r, "Line No": v.text.no, "Line Item": v.text.item, "Budget Amount": String(budget), "Additional": String(optional(v.text.additional)),
      "Variations": String(optional(v.text.variations)), "Notes": v.text.notes, "Approval File": approval[0] ?? "",
      "Board Approval File": board[0] ?? "", "Approval Files": list(approval), "Board Approval Files": list(board),
    }, awardsOf(r)));
    if (!keep) await discard(store, old);
    setDialog("");
  }

  async function deleteLine() {
    const old = [...lineFiles(line, "Approval"), ...lineFiles(line, "Board Approval")];
    await store.update("estateLines", (rows) => { const i = index(rows, line); return rows.filter((_, j) => j !== i); });
    setDialog(""); setPicked(-1);
    await discard(store, old);
  }

  return (
    <>
      <h2>Select Project</h2>
      <div className="filters">
        {searchBox}
        <label><span>Project</span>
          <select value={id} onChange={(e) => { setCode(e.target.value); setPicked(-1); }}>{options.map((p) => <option key={p["Code"]} value={p["Code"]}>{label(p)}</option>)}</select>
        </label>
      </div>
      <h2>Budget at a Glance</h2>
      <Metrics items={[["Line Budget", money(t.budget)], ["Revised Budget", money(t.revised)], ["Awarded / Committed", money(t.awarded)], ["Balance Remaining", money(t.balance)]]} />
      <p className="note">Budget used: {(t.revised ? (t.awarded / t.revised) * 100 : 0).toFixed(1)}% of revised line-item budget.</p>
      <Expander title="📊 Budget allocation chart">
        <Metrics items={[["Approved Project Budget", money(approved)], ["Allocated to Line Items", money(t.budget)], [unallocated >= 0 ? "Unallocated Balance" : "Over Budget", money(Math.abs(unallocated))]]} />
        <p><b>Budget allocated:</b> {used.toFixed(1)}%<progress value={Math.min(used, 100)} max={100} /></p>
        <p><b>Awarded / committed:</b> {committed.toFixed(1)}% of approved budget<progress value={Math.min(committed, 100)} max={100} /></p>
        {approved > 0 && t.revised > approved ? <p className="alert"><b>Budget warning:</b> Revised line-item budget is {money(t.revised - approved)} above the approved project budget.</p>
          : approved > 0 && t.revised > approved * 0.9 ? <p className="warn"><b>Budget alert:</b> More than 90% of the approved project budget has been allocated.</p>
          : <p className="ok">Budget allocation is within the approved project budget.</p>}
        <Donut slices={chart} format={(n) => money(n)} />
      </Expander>
      <Expander title="Project details and approval documents">
        <Files label="Special Approval / Approval File" value={project["Approval File"]} />
        <Files label="Board Approval File" value={project["Board Approval File"]} />
        <Form key={JSON.stringify(project)} submit="💾 Save Project Details" onSave={saveProject} fields={[
          { name: "name", label: "Project Name", value: project["Project Name"] },
          { name: "type", label: "Project Type", type: "select", options: PROJECT_TYPES, value: project["Project Type"] },
          { name: "status", label: "Status", type: "select", options: STATUSES, value: project["Status"] },
          { name: "ref", label: "Special Approval Reference", value: project["Special Approval Ref"] },
          { name: "budget", label: "Approved Budget", value: shown(project["Approved Budget"]) },
          { name: "notes", label: "Project Notes", type: "textarea", value: project["Notes"] },
          { name: "approval", label: "Replace / Add Approval File", type: "file" },
          { name: "board", label: "Replace / Add Board Approval", type: "file" },
        ]} />
      </Expander>

      <h2>Budget Line Items</h2>
      <Expander title="➕ Add a Budget Line Item"><Form fields={lineFields()} submit="💾 Add Line Item" onSave={addLine} /></Expander>
      <Table rows={own} picked={picked} onPick={(_, i) => setPicked(i)} empty="No budget items entered yet. Use 'Add a Budget Line Item' above." columns={[
        { label: "Line", get: (l) => l["Line No"] }, { label: "Budget Item", get: (l) => l["Line Item"] },
        { label: "Budgeted Amount", num: true, get: (l) => money(revised(l)) }, { label: "Awarded / Spent", num: true, get: (l) => money(awarded(l)) },
        { label: "Balance", num: true, get: (l) => money(revised(l) - awarded(l)) },
      ]} />
      {line && (
        <Expander key={picked} title={`Details — ${line["Line No"]} | ${line["Line Item"]}`} open>
          <p><b>Budget:</b> Rs. {money(revised(line))} · <b>Awarded:</b> Rs. {money(awarded(line))} · <b>Balance:</b> Rs. {money(revised(line) - awarded(line))}</p>
          <b>Supplier Awards</b>
          <Table rows={awardsOf(line)} empty="No supplier awards entered for this item." columns={[
            { label: "Supplier / Contractor", get: (a) => a.Supplier }, { label: "Date Awarded", get: (a) => a["Date Awarded"] },
            { label: "Awarded Amount", num: true, get: (a) => money(a.Amount) }, { label: "Remarks", get: (a) => a.Remarks },
          ]} />
          <div className="actions">
            <button type="button" className="primary" onClick={() => setDialog("awards")}>Manage Supplier Awards</button>
            <button type="button" className="secondary" onClick={() => setDialog("edit")}>Edit Budget Item</button>
          </div>
          {line["Notes"] && <p><b>Remarks</b><br />{line["Notes"]}</p>}
          <Files label="Approval / Supporting Files" value={list(lineFiles(line, "Approval"))} />
          <Files label="Board Approval / Award Files" value={list(lineFiles(line, "Board Approval"))} />
        </Expander>
      )}
      {line && dialog === "awards" && <Awards line={line} onClose={() => setDialog("")} onSave={(a) => changeLine(line, (r) => withAwards(r, a))} />}
      {line && dialog === "edit" && (
        <Modal title={`${id} — Line ${line["Line No"]}`} onClose={() => setDialog("")}>
          <Files label="Current Approval / Supporting Files" value={list(lineFiles(line, "Approval"))} />
          <Files label="Current Board Approval / Award Files" value={list(lineFiles(line, "Board Approval"))} />
          <Form fields={lineFields(line)} submit="💾 Save Changes" onSave={editLine}
            extra={<Danger label="🗑️ Delete Line Item" question="Delete this line item and its stored documents?" run={deleteLine} />} />
        </Modal>
      )}
    </>
  );
}

function Projects({ projects, lines, open }: { projects: Row[]; lines: Row[]; open: (code: string) => void }) {
  const store = useStore();
  const [chosen, setChosen] = useState("");
  const selected = projects.find((p) => p["Code"] === chosen) ?? projects[0];

  async function create(v: Values) {
    if (!v.text.name) throw new Error("Please enter the project name.");
    const budget = budgetOf(v.text.budget);
    const nextEp = (rows: Row[]) => `EP-${String(Math.max(0, ...rows.map((r) => Number(r["Code"].replace("EP-", "")) || 0)) + 1).padStart(4, "0")}`;
    const expected = nextEp(projects);
    const approval = v.files.approval[0] ? await store.upload(MODULE, `${expected}_Approval`, v.files.approval[0]) : "";
    const board = v.files.board[0] ? await store.upload(MODULE, `${expected}_BoardApproval`, v.files.board[0]) : "";
    await store.update("estateProjects", (rows) => [...rows, {
      "Code": nextEp(rows), "Date": v.text.date, "Estate": v.text.estate, "Project Name": v.text.name, "Project Type": v.text.type,
      "Special Approval Ref": v.text.ref, "Approval Date": v.text.approvalDate, "Approved Budget": String(budget), "Status": v.text.status,
      "Notes": v.text.notes, "Approval File": approval, "Board Approval File": board,
    }]);
  }

  async function remove(code: string) {
    const files = projects.filter((p) => p["Code"] === code).flatMap((p) => [...fileList(p["Approval File"]), ...fileList(p["Board Approval File"])]);
    files.push(...lines.filter((l) => l["Project Code"] === code).flatMap((l) => [...lineFiles(l, "Approval"), ...lineFiles(l, "Board Approval")]));
    await store.update("estateProjects", (rows) => rows.filter((r) => r["Code"] !== code));
    await store.update("estateLines", (rows) => rows.filter((r) => r["Project Code"] !== code));
    await discard(store, files);
  }

  return (
    <>
      <Expander title="➕ Add a New Project">
        <Form submit="💾 Save New Project" onSave={create} fields={[
          { name: "date", label: "Project / Request Date", type: "date", value: todayIso() },
          { name: "estate", label: "Estate", type: "select", options: ESTATES },
          { name: "name", label: "Project Name", placeholder: "e.g. CTC Non-Conventional Line" },
          { name: "type", label: "Project Type", type: "select", options: PROJECT_TYPES },
          { name: "status", label: "Project Status", type: "select", options: STATUSES },
          { name: "ref", label: "Special Approval Reference", placeholder: "e.g. ASP/ENG/2026/015" },
          { name: "approvalDate", label: "Special Approval Date", type: "date", value: todayIso() },
          { name: "budget", label: "Approved Budget Amount", placeholder: "e.g. 131,777,778" },
          { name: "notes", label: "Project Notes", type: "textarea", placeholder: "Brief description, scope, important remarks..." },
          { name: "approval", label: "📄 Special Approval / Approval File", type: "file" },
          { name: "board", label: "📑 Board Approval File", type: "file" },
        ]} />
      </Expander>
      <h2>Projects</h2>
      <Table rows={projects} empty="No special projects have been created." onPick={(p) => open(p["Code"])} columns={[
        { label: "Code", get: (p) => p["Code"] }, { label: "Estate", get: (p) => p["Estate"] }, { label: "Project", get: (p) => p["Project Name"] },
        { label: "Type", get: (p) => p["Project Type"] }, { label: "Status", get: (p) => p["Status"] },
        { label: "Approved Budget", num: true, get: (p) => money(num(p["Approved Budget"])) },
        { label: "Line Budget", num: true, get: (p) => money(totals(p["Code"], lines).budget) },
        { label: "Additional", num: true, get: (p) => money(totals(p["Code"], lines).additional) },
        { label: "Variations", num: true, get: (p) => money(totals(p["Code"], lines).variations) },
        { label: "Revised Budget", num: true, get: (p) => money(totals(p["Code"], lines).revised) },
        { label: "Awarded / Committed", num: true, get: (p) => money(totals(p["Code"], lines).awarded) },
        { label: "Live Balance", num: true, get: (p) => money(totals(p["Code"], lines).balance) },
        { label: "Utilization %", num: true, get: (p) => { const t = totals(p["Code"], lines); return `${(t.revised ? (t.awarded / t.revised) * 100 : 0).toFixed(1)}%`; } },
        { label: "Approval File", get: (p) => yes(p["Approval File"]) }, { label: "Board Approval", get: (p) => yes(p["Board Approval File"]) },
      ]} />
      {selected && (
        <Expander title="✏️ Edit or delete a project">
          <label><span>Select Project</span>
            <select value={selected["Code"]} onChange={(e) => setChosen(e.target.value)}>
              {projects.map((p) => <option key={p["Code"]} value={p["Code"]}>{p["Code"]} | {p["Estate"]} | {p["Project Name"]}</option>)}
            </select>
          </label>
          <div className="actions">
            <button type="button" className="primary" onClick={() => open(selected["Code"])}>✏️ Open Project for Editing</button>
            <Danger key={selected["Code"]} label="🗑️ Delete Project" question={`Delete ${selected["Code"]}, all its line items and documents?`} run={() => remove(selected["Code"])} />
          </div>
        </Expander>
      )}
    </>
  );
}

function Summary({ projects, lines }: { projects: Row[]; lines: Row[] }) {
  if (!projects.length) return <p className="note">No projects available.</p>;
  const all = projects.map((p) => totals(p["Code"], lines));
  const sum = (k: keyof (typeof all)[number]) => all.reduce((s, t) => s + t[k], 0);
  return (
    <>
      <h2>Overall Project Summary</h2>
      <Metrics items={[["Projects", projects.length], ["Approved Budget", money(projects.reduce((s, p) => s + num(p["Approved Budget"]), 0))], ["Awarded / Committed", money(sum("awarded"))], ["Balance Remaining", money(sum("balance"))]]} />
      <Expander title="Show full portfolio financial breakdown">
        <p>Line Budget: {money(sum("budget"))}<br />Additional: {money(sum("additional"))}<br />Variations: {money(sum("variations"))}<br />Revised Budget: {money(sum("revised"))}</p>
      </Expander>
      <h2>Project Financial Summary</h2>
      <Table rows={projects.map((p, i) => ({ p, t: all[i] }))} columns={[
        { label: "Code", get: (r) => r.p["Code"] }, { label: "Project", get: (r) => r.p["Project Name"] },
        { label: "Approved Budget", num: true, get: (r) => money(num(r.p["Approved Budget"])) },
        { label: "Line Budget", num: true, get: (r) => money(r.t.budget) }, { label: "Additional", num: true, get: (r) => money(r.t.additional) },
        { label: "Variations", num: true, get: (r) => money(r.t.variations) }, { label: "Revised Budget", num: true, get: (r) => money(r.t.revised) },
        { label: "Awarded", num: true, get: (r) => money(r.t.awarded) }, { label: "Live Balance", num: true, get: (r) => money(r.t.balance) },
        { label: "Utilization %", num: true, get: (r) => `${(r.t.revised ? (r.t.awarded / r.t.revised) * 100 : 0).toFixed(1)}%` },
      ]} />
    </>
  );
}

export default function EstateProjects() {
  const { data, error } = useData("estateProjects", "estateLines");
  const [code, setCode] = useState("");
  const [tab, setTab] = useState(0);
  if (!data) return <Waiting error={error} />;
  const projects = data.estateProjects, lines = data.estateLines;
  const open = (c: string) => { setCode(c); setTab(0); };
  return (
    <>
      <PageHeader eyebrow="Project Delivery" title="Estate Projects" icon="🏗️"
        description="Manage special projects, approved budgets, commitments, variations and available balances." />
      <Tabs on={tab} onChange={setTab} tabs={[
        ["📂 Project Budget", () => <Budget projects={projects} lines={lines} code={code} setCode={setCode} />],
        ["📁 Projects", () => <Projects projects={projects} lines={lines} open={open} />],
        ["📊 Overall Summary", () => <Summary projects={projects} lines={lines} />],
      ]} />
    </>
  );
}
