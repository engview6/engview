// Budget rules of estate_projects.py
import { fileList } from "./store";
import { num } from "./data";
import type { Row } from "./schedule";

export type Award = { "Supplier": string; "Date Awarded": string; "Amount": number; "Remarks": string };

/** Supplier awards of a budget line, including the older single supplier and amount. */
export function awardsOf(line: Row): Award[] {
  let parsed: unknown = [];
  try { parsed = JSON.parse(line["Awards"] || "[]"); } catch { /* older rows */ }
  const list = (Array.isArray(parsed) ? parsed : []).filter((r) => r && typeof r === "object").map((r) => ({
    "Supplier": String(r["Supplier"] ?? r["Awarded To"] ?? "").trim(), "Date Awarded": String(r["Date Awarded"] ?? "").trim(),
    "Amount": num(String(r["Amount"] ?? r["Awarded Amount"] ?? 0)), "Remarks": String(r["Remarks"] ?? r["Notes"] ?? "").trim(),
  })).filter((a) => a.Supplier || a.Amount > 0 || a["Date Awarded"] || a.Remarks);
  if (!list.length && ((line["Awarded To"] ?? "").trim() || num(line["Awarded Amount"]) > 0)) {
    list.push({ "Supplier": line["Awarded To"].trim(), "Date Awarded": "", "Amount": num(line["Awarded Amount"]), "Remarks": "" });
  }
  return list;
}

export function withAwards(line: Row, awards: Award[]): Row {
  return {
    ...line, "Awards": awards.length ? JSON.stringify(awards) : "", "Awarded Amount": String(awards.reduce((s, a) => s + a.Amount, 0)),
    "Awarded To": [...new Set(awards.map((a) => a.Supplier).filter(Boolean))].join(", "),
  };
}

export const lineFiles = (line: Row, kind: "Approval" | "Board Approval") => {
  const many = fileList(line[`${kind} Files`]);
  return many.length ? many : fileList(line[`${kind} File`]);
};
export const awarded = (line: Row) => awardsOf(line).reduce((s, a) => s + a.Amount, 0);
export const revised = (line: Row) => num(line["Budget Amount"]) + num(line["Additional"]) + num(line["Variations"]);

export function totals(code: string, lines: Row[]) {
  const own = lines.filter((l) => l["Project Code"] === code);
  const sum = (f: (l: Row) => number) => own.reduce((s, l) => s + f(l), 0);
  const t = {
    budget: sum((l) => num(l["Budget Amount"])), additional: sum((l) => num(l["Additional"])), variations: sum((l) => num(l["Variations"])),
    revised: sum(revised), awarded: sum(awarded), balance: 0,
  };
  t.balance = t.revised - t.awarded;
  return t;
}
