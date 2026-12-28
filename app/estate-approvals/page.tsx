"use client";
import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useData, useStore, Waiting } from "@/components/AppShell";
import { Danger, Files, Form, Modal, Table, type Field, type Values } from "@/components/ui";
import { ESTATES, PROJECT_TYPES } from "@/lib/lists";
import { money, parseAmount, today, todayIso } from "@/lib/data";
import { toDay, type Row } from "@/lib/schedule";

const STATUSES = ["Pending", "On Approval", "Approved", "Terminated"];
const PILL: Record<string, string> = { "Pending": "pill wait", "On Approval": "pill blue", "Approved": "pill", "Terminated": "pill stop" };
const SORTS = ["Date Received", "Days", "Estate", "Project Name", "Status", "Code"];

const blank = (v: string) => !v || ["nan", "NaT"].includes(v.trim());
const days = (r: Row) => {
  const received = toDay(r["Date Received"]);
  return ["Approved", "Terminated"].includes(r["Status"]) || received === null ? 0 : today() - received;
};
const date = (v: string) => (blank(v) ? "-" : v.slice(0, 10).split("-").reverse().join("/"));
const nextEa = (rows: Row[]) => `EA-${String(Math.max(0, ...rows.map((r) => Number(r["Code"].replace("EA-", "")) || 0)) + 1).padStart(4, "0")}`;

const main = (r?: Row): Field[] => [
  { name: "received", label: "Date Received", type: "date", value: r?.["Date Received"].slice(0, 10) || todayIso() },
  { name: "estate", label: "Estate", type: "select", options: ESTATES, value: r?.["Estate"] },
  { name: "name", label: "Name of the Project", value: r?.["Project Name"], placeholder: "Enter the project or request name" },
  { name: "type", label: "Project Type", type: "select", options: PROJECT_TYPES, value: r?.["Project Type"] },
];

function Edit({ row, onClose }: { row: Row; onClose: () => void }) {
  const store = useStore();
  const code = row["Code"];
  const old = blank(row["Approval Document"]) ? "" : row["Approval Document"].trim();

  async function save(v: Values) {
    if (!v.text.name) throw new Error("Please enter the project name.");
    const amount = v.text.amount ? parseAmount(v.text.amount) : 0;
    if (amount === null) throw new Error("Enter a valid approved amount.");
    let document = old;
    const file = v.files.document[0];
    if (file) document = await store.upload("Estate Approvals", code, file);
    await store.update("approvals", (rows) => {
      const i = rows.findIndex((r) => r["Code"] === code);
      if (i < 0) throw new Error(`${code} could not be found.`);
      rows[i] = {
        ...rows[i], "Date Received": v.text.received, "Estate": v.text.estate, "Project Name": v.text.name, "Project Type": v.text.type,
        "Date Completed": v.text.completed, "Date Approved": v.text.approved, "Approved Amount": amount.toFixed(amount % 1 ? 2 : 1),
        "Approved Contractor": v.text.contractor, "Status": v.text.status, "Remarks": v.text.remarks, "Approval Document": document,
      };
      return rows;
    });
    // remove the previous attachment only once the record points at the new one
    if (file && old && old !== document) await store.remove(old);
    onClose();
  }

  async function remove() {
    await store.update("approvals", (rows) => rows.filter((r) => r["Code"] !== code));
    if (old) await store.remove(old).catch(() => {});
    onClose();
  }

  return (
    <Modal title={`${code} — Edit Project Details`} onClose={onClose}>
      {old && <Files label="Current document" value={old} />}
      <Form submit="💾 Save Changes" onSave={save} extra={<Danger label="🗑️ Delete Entry" question={`Permanently delete ${code}?`} run={remove} />} fields={[
        ...main(row),
        { name: "completed", label: "Date Completed (leave blank if not available)", type: "date", value: blank(row["Date Completed"]) ? "" : row["Date Completed"].slice(0, 10) },
        { name: "approved", label: "Approved Date (leave blank if not available)", type: "date", value: blank(row["Date Approved"]) ? "" : row["Date Approved"].slice(0, 10) },
        { name: "amount", label: "Approved Amount", value: blank(row["Approved Amount"]) ? "" : row["Approved Amount"] },
        { name: "contractor", label: "Contractor", value: blank(row["Approved Contractor"]) ? "" : row["Approved Contractor"] },
        { name: "status", label: "Status", type: "select", options: STATUSES, value: row["Status"] },
        { name: "remarks", label: "Remarks", type: "textarea", value: blank(row["Remarks"]) ? "" : row["Remarks"], placeholder: "Enter any comments, approval notes, observations, etc." },
        { name: "document", label: "Upload / Replace Approval Document", type: "file", wide: true },
      ]} />
    </Modal>
  );
}

export default function EstateApprovals() {
  const store = useStore();
  const { data, error } = useData("approvals");
  const [filter, setFilter] = useState({ search: "", estate: "", status: "", type: "", sort: "Date Received", order: "Descending" });
  const [size, setSize] = useState(20);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState("");
  const [notice, setNotice] = useState("");
  if (!data) return <Waiting error={error} />;
  const all = data.approvals;

  const clear = () => { setFilter({ search: "", estate: "", status: "", type: "", sort: "Date Received", order: "Descending" }); setPage(1); };
  const set = (key: keyof typeof filter, value: string) => { setFilter({ ...filter, [key]: value }); setPage(1); };
  const term = filter.search.toLowerCase();
  const found = all.filter((r) =>
    (!term || [r["Code"], r["Estate"], r["Project Name"]].some((x) => x.toLowerCase().includes(term))) &&
    (!filter.estate || r["Estate"] === filter.estate) && (!filter.status || r["Status"] === filter.status) && (!filter.type || r["Project Type"] === filter.type));
  found.sort((a, b) => {
    const order = filter.sort === "Days" ? days(a) - days(b)
      : filter.sort === "Date Received" ? (toDay(a["Date Received"]) ?? 0) - (toDay(b["Date Received"]) ?? 0)
      : a[filter.sort].toLowerCase().localeCompare(b[filter.sort].toLowerCase());
    return filter.order === "Ascending" ? order : -order;
  });
  const pages = Math.max(1, Math.ceil(found.length / size)), current = Math.min(page, pages);
  const shown = found.slice((current - 1) * size, current * size);
  const row = all.find((r) => r["Code"] === editing);

  async function create(v: Values) {
    if (!v.text.name) throw new Error("Please enter the project name.");
    let code = "";
    await store.update("approvals", (rows) => {
      code = nextEa(rows);
      return [...rows, {
        "Code": code, "Date Received": v.text.received, "Estate": v.text.estate, "Project Name": v.text.name, "Project Type": v.text.type,
        "Date Approved": "", "Date Completed": "", "Approved Amount": "", "Approved Contractor": "", "Status": "Pending", "Remarks": "", "Approval Document": "",
      }];
    });
    setNotice(`${code} — ${v.text.name} added to the register.`);
    clear(); setCreating(false);
  }

  const select = (label: string, key: keyof typeof filter, options: string[], all?: string) => (
    <label><span>{label}</span>
      <select value={filter[key]} onChange={(e) => set(key, e.target.value)}>
        {all && <option value="">{all}</option>}
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
  const pager = (
    <div className="actions">
      <button type="button" className="secondary" disabled={current <= 1} onClick={() => setPage(current - 1)}>← Previous</button>
      <b>Page {current} / {pages}</b>
      <button type="button" className="secondary" disabled={current >= pages} onClick={() => setPage(current + 1)}>Next →</button>
    </div>
  );

  return (
    <>
      <PageHeader eyebrow="Engineering Operations" title="Estate Approvals" icon="📑"
        description="Review incoming estate requests, follow approval progress and manage supporting documents." />
      <div className="actions">
        <button type="button" className="primary" onClick={() => setCreating(true)}>＋ New Estate Request</button>
        <span className="note">{all.length} estate approval request(s) currently recorded.</span>
      </div>
      {notice && <p className="good" role="status">{notice}</p>}
      <h2>Estate Approval Entry List</h2>
      <button type="button" className="secondary" onClick={clear}>↺ Clear Filters</button>
      <div className="filters">
        <label><span>🔍 Search</span><input value={filter.search} placeholder="Project, estate or code..." onChange={(e) => set("search", e.target.value)} /></label>
        {select("Estate", "estate", ESTATES, "All Estates")}
        {select("Status", "status", STATUSES, "All Statuses")}
        {select("Project Type", "type", PROJECT_TYPES, "All Types")}
        {select("Sort By", "sort", SORTS)}
        {select("Sort Order", "order", ["Ascending", "Descending"])}
        <label><span>Rows per page</span><select value={size} onChange={(e) => { setSize(+e.target.value); setPage(1); }}>{[10, 20, 30, 50].map((n) => <option key={n}>{n}</option>)}</select></label>
      </div>
      <p className="note">Showing {found.length ? (current - 1) * size + 1 : 0}–{Math.min(current * size, found.length)} of {found.length} filtered / {all.length} total project requests</p>
      {pager}
      <Table rows={shown} empty="No matching requests." onPick={(r) => setEditing(r["Code"])} columns={[
        { label: "Code", get: (r) => <b>{r["Code"]}</b> }, { label: "Received", get: (r) => date(r["Date Received"]) },
        { label: "Estate", get: (r) => r["Estate"] }, { label: "Project", get: (r) => r["Project Name"] }, { label: "Type", get: (r) => r["Project Type"] },
        { label: "Status", get: (r) => <span className={PILL[r["Status"]] ?? "pill stop"}>{r["Status"]}</span> },
        { label: "Days", num: true, get: (r) => (days(r) > 14 ? <b>🔴 {days(r)}</b> : days(r)) },
        { label: "Approved", get: (r) => (blank(r["Date Approved"]) ? "-" : r["Date Approved"].slice(0, 10)) },
        { label: "Amount", num: true, get: (r) => (blank(r["Approved Amount"]) ? "-" : money(Number(r["Approved Amount"]) || 0, 2)) },
        { label: "Contractor", get: (r) => (blank(r["Approved Contractor"]) ? "-" : r["Approved Contractor"]) },
        { label: "Remarks", get: (r) => (blank(r["Remarks"]) ? "-" : r["Remarks"]) },
        { label: "File", get: (r) => (blank(r["Approval Document"]) ? "-" : "📎") },
      ]} />
      {pager}
      {creating && (
        <Modal title="New Estate Request" onClose={() => setCreating(false)}>
          <p>New request serial number: <b>{nextEa(all)}</b>. It will be created with Pending status.</p>
          <Form fields={main()} submit="Save New Request" onSave={create} />
        </Modal>
      )}
      {row && <Edit row={row} onClose={() => setEditing("")} />}
    </>
  );
}
