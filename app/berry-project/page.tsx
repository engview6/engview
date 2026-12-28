"use client";
import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useData, useStore, Waiting } from "@/components/AppShell";
import { Danger, Expander, Files, Form, Metrics, Table, Tabs, type Field, type Values } from "@/components/ui";
import { Bars } from "@/components/charts";
import { money, nextCode, num, parseAmount, todayIso } from "@/lib/data";
import type { Data } from "@/lib/store";
import type { Row } from "@/lib/schedule";

const STATUSES = ["Planning", "Approval Pending", "Approved", "In Progress", "Completed", "On Hold"];
const TYPES = ["Strawberry", "Open Field"];
const MODULE = "Berry Project" as const;
type Berry = Pick<Data, "phases" | "berryLines" | "awards" | "operations">;
const cash = (n: number) => money(n, 2);
const sum = (rows: Row[], column: string) => rows.reduce((s, r) => s + num(r[column]), 0);
const amountOf = (text: string, message: string) => {
  const n = parseAmount(text);
  if (n === null) throw new Error(message);
  return n;
};
const sameName = (rows: Row[], name: string, except = "") =>
  rows.some((r) => r["Phase Name"].toLowerCase() === name.toLowerCase() && r["Phase Code"] !== except);

const phaseFields = (p?: Row, name?: string): Field[] => [
  { name: "name", label: "Phase name", value: p?.["Phase Name"] ?? name },
  { name: "budget", label: "Approved overall budget (optional)", value: p?.["Approved Budget"], placeholder: "e.g. 5,000,000" },
  { name: "status", label: "Status", type: "select", options: STATUSES, value: p?.["Status"] },
  { name: "ref", label: "Approval reference (optional)", value: p?.["Approval Reference"] },
  { name: "remarks", label: "Remarks (optional)", type: "textarea", value: p?.["Remarks"] },
];
const phaseValues = (v: Values) => {
  if (!v.text.name) throw new Error("Enter a phase name.");
  return {
    "Phase Name": v.text.name, "Approved Budget": String(v.text.budget ? amountOf(v.text.budget, "Enter a valid non-negative budget.") : 0),
    "Status": v.text.status, "Approval Reference": v.text.ref, "Remarks": v.text.remarks,
  };
};

function Phases({ data, open }: { data: Berry; open: (code: string) => void }) {
  const store = useStore();
  const { phases, berryLines, awards, operations } = data;
  const nextName = (type: string) => {
    let n = 1;
    while (phases.some((p) => p["Phase Name"] === `${type} Phase ${String(n).padStart(2, "0")}`)) n++;
    return `${type} Phase ${String(n).padStart(2, "0")}`;
  };
  const create = (type: string) => async (v: Values) => {
    const values = phaseValues(v);
    await store.update("phases", (rows) => {
      if (sameName(rows, v.text.name)) throw new Error("A phase with this name already exists. Please use a different name.");
      return [...rows, { "Phase Code": nextCode(rows, "Phase Code", "BRY"), "Phase Type": type, ...values, "Created Date": todayIso() }];
    });
  };
  const edit = (code: string) => async (v: Values) => {
    const values = phaseValues(v);
    await store.update("phases", (rows) => {
      if (sameName(rows, v.text.name, code)) throw new Error("Another phase already uses this name.");
      return rows.map((r) => (r["Phase Code"] === code ? { ...r, ...values } : r));
    });
  };
  const remove = async (code: string) => {
    if (berryLines.some((l) => l["Phase Code"] === code) || operations.some((o) => o["Phase Code"] === code)) {
      throw new Error("This phase has planning or operational records. Delete those records first before deleting the phase.");
    }
    await store.update("phases", (rows) => rows.filter((r) => r["Phase Code"] !== code));
  };

  return (
    <>
      <h2>Project Phases</h2>
      <p>Choose a phase to open its Planning & Construction and Operation records.</p>
      <div className="two">
        {TYPES.map((type) => (
          <div key={type}>
            <Expander title={`➕ Add ${type} Phase`}>
              <Form key={nextName(type)} fields={phaseFields(undefined, nextName(type))} submit={`Create ${type} Phase`} onSave={create(type)} />
            </Expander>
          </div>
        ))}
      </div>
      {!phases.length && <p className="note">No phases have been created yet. Add your first Strawberry or Open Field phase above.</p>}
      {!!phases.length && TYPES.map((type) => {
        const group = phases.filter((p) => p["Phase Type"] === type);
        return (
          <section key={type}>
            <h2>{type === "Strawberry" ? "🍓" : "🌱"} {type} Phases</h2>
            {!group.length && <p className="note">No phases added yet.</p>}
            <div className="two">
              {group.map((p) => {
                const code = p["Phase Code"];
                return (
                  <div key={code}>
                    <article className="project-box">
                      <small>{type} · {code}</small>
                      <h3>{p["Phase Name"]}</h3>
                      <div>Status: <b>{p["Status"]}</b></div>
                      <div>Planning budget: {cash(sum(berryLines.filter((l) => l["Phase Code"] === code), "Budgeted Amount"))}</div>
                      <div>Awarded: {cash(sum(awards.filter((a) => a["Phase Code"] === code), "Awarded Amount"))}</div>
                      <button type="button" className="secondary" onClick={() => open(code)}>Open {p["Phase Name"]}</button>
                    </article>
                    <Expander title={`Edit ${p["Phase Name"]}`}>
                      <Form key={JSON.stringify(p)} fields={phaseFields(p)} submit="Save changes" onSave={edit(code)}
                        extra={<Danger label="Delete phase" question={`Delete ${p["Phase Name"]}?`} run={() => remove(code)} />} />
                    </Expander>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

function Planning({ code, data }: { code: string; data: Berry }) {
  const store = useStore();
  const lines = data.berryLines.filter((l) => l["Phase Code"] === code);
  const awards = data.awards.filter((a) => a["Phase Code"] === code);
  const [lineCode, setLineCode] = useState("");
  const [awardLine, setAwardLine] = useState("");
  const [awardCode, setAwardCode] = useState("");
  const line = lines.find((l) => l["Line Code"] === lineCode) ?? lines[0];
  const chosen = lines.find((l) => l["Line Code"] === awardLine) ?? lines[0];
  const award = awards.find((a) => a["Award Code"] === awardCode) ?? awards[0];
  const awardedTo = (l: Row) => sum(awards.filter((a) => a["Line Code"] === l["Line Code"]), "Awarded Amount");
  const itemName = (c: string) => lines.find((l) => l["Line Code"] === c)?.["Line Item"] ?? "";

  const lineFields = (l?: Row): Field[] => [
    { name: "item", label: "Line item description", value: l?.["Line Item"], placeholder: "e.g. Poly tunnel structure" },
    { name: "budget", label: "Budgeted amount", value: l?.["Budgeted Amount"], placeholder: "e.g. 1,250,000" },
    { name: "remarks", label: "Remarks (optional)", type: "textarea", value: l?.["Remarks"] },
  ];
  const lineValues = (v: Values) => {
    if (!v.text.item) throw new Error("Enter a line item description.");
    return { "Line Item": v.text.item, "Budgeted Amount": String(amountOf(v.text.budget, "Enter a valid non-negative budget amount.")), "Remarks": v.text.remarks };
  };
  const addLine = async (v: Values) => {
    const values = lineValues(v);
    await store.update("berryLines", (rows) => [...rows, { "Line Code": nextCode(rows, "Line Code", "BRL"), "Phase Code": code, ...values, "Created Date": todayIso() }]);
  };
  const editLine = async (v: Values) => {
    const values = lineValues(v);
    await store.update("berryLines", (rows) => rows.map((r) => (r["Line Code"] === line["Line Code"] ? { ...r, ...values } : r)));
  };
  const deleteLine = async () => {
    if (awards.some((a) => a["Line Code"] === line["Line Code"])) throw new Error("This line item has award records. Delete those award records first.");
    await store.update("berryLines", (rows) => rows.filter((r) => r["Line Code"] !== line["Line Code"]));
  };
  const addAward = async (v: Values) => {
    if (!v.text.to) throw new Error("Enter the contractor / awarded-to name.");
    const amount = parseAmount(v.text.amount);
    if (amount === null || amount <= 0) throw new Error("Enter an actual awarded amount greater than zero.");
    const expected = nextCode(data.awards, "Award Code", "BRA");
    const document = v.files.document[0] ? await store.upload(MODULE, expected, v.files.document[0]) : "";
    await store.update("awards", (rows) => [...rows, {
      "Award Code": nextCode(rows, "Award Code", "BRA"), "Line Code": chosen["Line Code"], "Phase Code": code, "Date Awarded": v.text.date,
      "Awarded To": v.text.to, "Awarded Amount": String(amount), "Approval Document": document, "Remarks": v.text.remarks,
    }]);
  };
  const deleteAward = async () => {
    await store.update("awards", (rows) => rows.filter((r) => r["Award Code"] !== award["Award Code"]));
  };
  const picker = (label: string, rows: Row[], key: string, value: string, set: (v: string) => void, text: (r: Row) => string) => (
    <label><span>{label}</span><select value={value} onChange={(e) => set(e.target.value)}>{rows.map((r) => <option key={r[key]} value={r[key]}>{text(r)}</option>)}</select></label>
  );

  return (
    <>
      <h2>Budget Line Items</h2>
      <Expander title="➕ Add approved budget line item"><Form fields={lineFields()} submit="Add line item" onSave={addLine} /></Expander>
      {!lines.length ? <p className="note">Add approved budget line items to start tracking awards and balances.</p> : (
        <>
          <Table rows={lines} columns={[
            { label: "Line Code", get: (l) => l["Line Code"] }, { label: "Line Item", get: (l) => l["Line Item"] },
            { label: "Budgeted Amount", num: true, get: (l) => cash(num(l["Budgeted Amount"])) },
            { label: "Awarded / Committed", num: true, get: (l) => cash(awardedTo(l)) },
            { label: "Remaining Budget", num: true, get: (l) => cash(num(l["Budgeted Amount"]) - awardedTo(l)) },
            { label: "Awards", num: true, get: (l) => awards.filter((a) => a["Line Code"] === l["Line Code"]).length },
          ]} />
          <Expander title="✏️ Edit or delete a line item">
            {picker("Choose line item", lines, "Line Code", line["Line Code"], setLineCode, (l) => `${l["Line Code"]} — ${l["Line Item"]}`)}
            <Form key={JSON.stringify(line)} fields={lineFields(line)} submit="Save line item" onSave={editLine}
              extra={<Danger key={line["Line Code"]} label="Delete line item" question={`Delete ${line["Line Code"]}?`} run={deleteLine} />} />
          </Expander>
          <h2>Record an Award</h2>
          {picker("Select a line item to record an actual award", lines, "Line Code", chosen["Line Code"], setAwardLine, (l) => `${l["Line Code"]} — ${l["Line Item"]}`)}
          <Expander title="➕ Add an award / commitment">
            <Form key={chosen["Line Code"]} submit="Save award record" onSave={addAward} fields={[
              { name: "date", label: "Date awarded", type: "date", value: todayIso() },
              { name: "to", label: "Awarded to / contractor" },
              { name: "amount", label: "Actual awarded amount", placeholder: "e.g. 450,000" },
              { name: "document", label: "Approval / award document", type: "file" },
              { name: "remarks", label: "Remark", type: "textarea" },
            ]} />
          </Expander>
          {!awards.length ? <p className="note">No award records entered yet.</p> : (
            <Expander title={`📋 Award register (${awards.length} records)`}>
              <Table rows={awards} columns={[
                { label: "Award Code", get: (a) => a["Award Code"] }, { label: "Line Item", get: (a) => itemName(a["Line Code"]) },
                { label: "Date Awarded", get: (a) => a["Date Awarded"] }, { label: "Awarded To", get: (a) => a["Awarded To"] },
                { label: "Awarded Amount", num: true, get: (a) => cash(num(a["Awarded Amount"])) },
              ]} />
              {picker("Select an award to view its document or delete it", awards, "Award Code", award["Award Code"], setAwardCode, (a) => a["Award Code"])}
              <Files label="Saved document" value={award["Approval Document"]} />
              {award["Remarks"] && <p className="note">Remark: {award["Remarks"]}</p>}
              <Danger key={award["Award Code"]} label="Delete selected award record" question={`Delete ${award["Award Code"]}?`} run={deleteAward} />
            </Expander>
          )}
          <Expander title="📊 Budget vs actual awarded chart">
            <p className="note">Green: budgeted · Amber: actual awarded</p>
            <Bars rows={lines.map((l) => ({ label: `${l["Line Code"]} · ${l["Line Item"]}`, value: num(l["Budgeted Amount"]), second: awardedTo(l) }))} format={cash} />
          </Expander>
        </>
      )}
    </>
  );
}

function Operation({ code, data }: { code: string; data: Berry }) {
  const store = useStore();
  const own = data.operations.filter((o) => o["Phase Code"] === code);
  const [chosen, setChosen] = useState("");
  const op = own.find((o) => o["Operation Code"] === chosen) ?? own[0];

  const fields = (o?: Row): Field[] => [
    { name: "item", label: "Operational item / description", value: o?.["Item Name"], placeholder: "e.g. Fertiliser purchase", wide: true },
    { name: "date", label: "Date", type: "date", value: o?.["Date"] || todayIso() },
    { name: "to", label: "Awarded to / supplier", value: o?.["Awarded To"] },
    { name: "source", label: "Budget taken from", value: o?.["Budget Taken From"], placeholder: "e.g. Approved operating budget / Phase budget" },
    { name: "budget", label: "Budgeted amount", value: o?.["Budgeted Amount"], placeholder: "e.g. 250,000" },
    { name: "spent", label: "Cost / amount spent", value: o?.["Amount Spent"], placeholder: "e.g. 185,000" },
    { name: "document", label: o ? "Replace supporting document (optional)" : "Approval / supporting document", type: "file" },
    { name: "remarks", label: "Remarks", type: "textarea", value: o?.["Remarks"] },
  ];
  const values = (v: Values) => {
    if (!v.text.item) throw new Error("Enter the operational item description.");
    const budget = amountOf(v.text.budget, "Enter valid non-negative budgeted and spent amounts.");
    const spent = amountOf(v.text.spent, "Enter valid non-negative budgeted and spent amounts.");
    const date = v.text.date || todayIso();
    return {
      "Item Name": v.text.item, "Date": date, "Year": date.slice(0, 4), "Awarded To": v.text.to, "Budget Taken From": v.text.source,
      "Budgeted Amount": String(budget), "Amount Spent": String(spent), "Remaining Budget": String(budget - spent), "Remarks": v.text.remarks,
    };
  };
  const add = async (v: Values) => {
    const record = values(v);
    const expected = nextCode(data.operations, "Operation Code", "BRO");
    const document = v.files.document[0] ? await store.upload(MODULE, expected, v.files.document[0]) : "";
    await store.update("operations", (rows) => [...rows, { "Operation Code": nextCode(rows, "Operation Code", "BRO"), "Phase Code": code, ...record, "Approval Document": document }]);
  };
  const edit = async (v: Values) => {
    const record = values(v);
    const id = op["Operation Code"];
    const document = v.files.document[0] ? await store.upload(MODULE, id, v.files.document[0]) : op["Approval Document"];
    await store.update("operations", (rows) => rows.map((r) => (r["Operation Code"] === id ? { ...r, ...record, "Approval Document": document } : r)));
  };
  const remove = async () => {
    await store.update("operations", (rows) => rows.filter((r) => r["Operation Code"] !== op["Operation Code"]));
    if (op["Approval Document"]) await store.remove(op["Approval Document"]).catch(() => {});
  };
  const budgeted = sum(own, "Budgeted Amount"), spent = sum(own, "Amount Spent");

  return (
    <>
      <h2>Operational Budget & Expenditure</h2>
      <p className="note">Add costs here. Each item has a unique code and an automatically calculated balance.</p>
      <Expander title="➕ Add operational item"><Form fields={fields()} submit="Save operational item" onSave={add} /></Expander>
      <Table rows={own} empty="No operational items entered yet." columns={[
        { label: "Code", get: (o) => o["Operation Code"] }, { label: "Date", get: (o) => o["Date"] }, { label: "Year", get: (o) => o["Year"] },
        { label: "Operational Item", get: (o) => o["Item Name"] }, { label: "Budgeted", num: true, get: (o) => cash(num(o["Budgeted Amount"])) },
        { label: "Spent", num: true, get: (o) => cash(num(o["Amount Spent"])) }, { label: "Balance", num: true, get: (o) => cash(num(o["Budgeted Amount"]) - num(o["Amount Spent"])) },
      ]} />
      {op && (
        <Expander title="📎 View documents / edit or delete operational item">
          <label><span>Choose operational item</span><select value={op["Operation Code"]} onChange={(e) => setChosen(e.target.value)}>{own.map((o) => <option key={o["Operation Code"]} value={o["Operation Code"]}>{o["Operation Code"]} — {o["Item Name"]}</option>)}</select></label>
          <Files label="Saved document" value={op["Approval Document"]} />
          <p>Remarks: {op["Remarks"] || "—"}</p>
          <Form key={JSON.stringify(op)} fields={fields(op)} submit="Save changes" onSave={edit}
            extra={<Danger key={op["Operation Code"]} label="Delete item" question={`Delete ${op["Operation Code"]}?`} run={remove} />} />
        </Expander>
      )}
      <h2>Operational Budget Summary</h2>
      <Metrics items={[["Operational budgeted", cash(budgeted)], ["Total spent", cash(spent)], ["Remaining after spend", cash(budgeted - spent)]]} />
    </>
  );
}

export default function BerryProject() {
  const { data, error } = useData("phases", "berryLines", "awards", "operations");
  const [code, setCode] = useState("");
  if (!data) return <Waiting error={error} />;
  const phase = data.phases.find((p) => p["Phase Code"] === code);
  const awarded = sum(data.awards.filter((a) => a["Phase Code"] === code), "Awarded Amount");
  const planned = sum(data.berryLines.filter((l) => l["Phase Code"] === code), "Budgeted Amount");
  return (
    <>
      <PageHeader eyebrow="Agricultural Development" title="Berry Project" icon="🍓"
        description="Manage Strawberry and Open Field phases, planning, construction awards and operating costs." />
      {!phase ? <Phases data={data} open={setCode} /> : (
        <>
          <button type="button" className="secondary back" onClick={() => setCode("")}>← Back to all Berry phases</button>
          <h2>{phase["Phase Name"]}</h2>
          <p className="note">{phase["Phase Type"]} · Phase code: {phase["Phase Code"]} · Status: {phase["Status"]}</p>
          <Metrics items={[["Approved Budget", cash(num(phase["Approved Budget"]))], ["Awarded", cash(awarded)], ["Balance", cash(planned - awarded)]]} />
          <Tabs tabs={[
            ["🏗️ Planning & Construction", () => <Planning key={code} code={code} data={data} />],
            ["🌿 Operation", () => <Operation key={code} code={code} data={data} />],
          ]} />
        </>
      )}
    </>
  );
}
