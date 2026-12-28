/** Amounts are stored as text, sometimes with thousands separators. */
export const num = (value: string | undefined) => {
  const n = Number(String(value ?? "").replace(/[, ]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
/** A typed amount: null when blank, negative or not a number. */
export const parseAmount = (value: string) => {
  const s = value.replace(/[, ]/g, "");
  const n = Number(s);
  return s && Number.isFinite(n) && n >= 0 ? n : null;
};
export const money = (n: number, digits = 0) =>
  n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

const colombo = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
export const todayIso = () => colombo();
/** Today in Sri Lanka, as a day number. */
export function today(): number {
  const [y, m, d] = colombo().split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 864e5;
}
export const stamp = () => new Date().toLocaleString("sv-SE", { timeZone: "Asia/Colombo" }).replace(" ", "T");

/** Next code such as PRJ-0004. */
export function nextCode(rows: Record<string, string>[], column: string, prefix: string) {
  const used = rows.map((r) => new RegExp(`^${prefix}-(\\d+)$`).exec((r[column] ?? "").trim())).map((m) => (m ? +m[1] : 0));
  return `${prefix}-${String(Math.max(0, ...used) + 1).padStart(4, "0")}`;
}
