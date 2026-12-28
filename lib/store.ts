// Reads and writes the same CSV registers and attachments as the Streamlit app, through the Apps Script gateway.
import Papa from "papaparse";
import { md5 } from "js-md5";
import type { Row } from "./schedule";

export type Config = { googleClientId: string; gatewayUrl: string };

export const REGISTERS = {
  approvals: ["estate_approvals.csv", ["Code", "Date Received", "Estate", "Project Name", "Project Type", "Date Approved", "Date Completed", "Approved Amount", "Approved Contractor", "Status", "Remarks", "Approval Document"]],
  estateProjects: ["estate_projects.csv", ["Code", "Date", "Estate", "Project Name", "Project Type", "Special Approval Ref", "Approval Date", "Approved Budget", "Status", "Notes", "Approval File", "Board Approval File"]],
  estateLines: ["estate_project_lines.csv", ["Project Code", "Line No", "Line Item", "Budget Amount", "Additional", "Variations", "Awarded Amount", "Awarded To", "Notes", "Approval File", "Board Approval File", "Approval Files", "Board Approval Files", "Awards"]],
  phases: ["berry_phases.csv", ["Phase Code", "Phase Type", "Phase Name", "Approved Budget", "Status", "Approval Reference", "Remarks", "Created Date"]],
  berryLines: ["berry_planning_lines.csv", ["Line Code", "Phase Code", "Line Item", "Budgeted Amount", "Remarks", "Created Date"]],
  awards: ["berry_planning_awards.csv", ["Award Code", "Line Code", "Phase Code", "Date Awarded", "Awarded To", "Awarded Amount", "Approval Document", "Remarks"]],
  operations: ["berry_operational_items.csv", ["Operation Code", "Phase Code", "Item Name", "Date", "Year", "Awarded To", "Budget Taken From", "Budgeted Amount", "Amount Spent", "Remaining Budget", "Approval Document", "Remarks"]],
  projects: ["project_management_projects.csv", ["Project Code", "Project Name", "Project Manager", "Project Start", "Status", "Description", "Created At"]],
  tasks: ["project_management_tasks.csv", ["Task ID", "Project Code", "WBS", "Task Name", "Parent Task ID", "Duration Days", "Planned Start", "Dependencies", "Actual Start", "Actual Finish", "Percent Complete", "Is Milestone", "Notes", "Created At", "Updated At"]],
  baselines: ["project_management_baselines.csv", ["Baseline ID", "Project Code", "Baseline Name", "Captured At", "Task ID", "WBS", "Task Name", "Baseline Start", "Baseline Finish", "Baseline Duration", "Baseline Predecessors"]],
  changes: ["project_management_change_log.csv", ["Timestamp", "Project Code", "Task ID", "Event", "Details"]],
} as const;
export type Key = keyof typeof REGISTERS;

type Table = { rows: Row[]; columns: string[]; hash: string };
export type Data = Record<Key, Row[]>;

const base = process.env.NEXT_PUBLIC_BASE ?? "";

export async function loadConfig(): Promise<Config> {
  return (await fetch(`${base}/config.json`, { cache: "no-store" })).json();
}

const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
function toB64(bytes: Uint8Array) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

export function parseTable(key: Key, bytes: Uint8Array): Table {
  const text = new TextDecoder().decode(bytes); // the decoder drops a byte-order mark
  const result = Papa.parse<Row>(text, { header: true, skipEmptyLines: true });
  const columns = [...(result.meta.fields ?? [])];
  for (const c of REGISTERS[key][1]) if (!columns.includes(c)) columns.push(c);
  const rows = result.data.map((r) => Object.fromEntries(columns.map((c) => [c, r[c] ?? ""])) as Row);
  return { rows, columns, hash: md5(bytes) };
}

export function writeTable(columns: string[], rows: Row[]): Uint8Array {
  const data = rows.map((r) => columns.map((c) => r[c] ?? ""));
  return new TextEncoder().encode(Papa.unparse({ fields: columns, data }, { newline: "\n" }) + "\n");
}

export class Store {
  private cache = new Map<Key, Table>();
  private files = new Map<string, File>(); // sample mode only
  private queue: Promise<unknown> = Promise.resolve();
  onChange: () => void = () => {};

  constructor(private config: Config, private token: string, private onSignedOut: (message: string) => void) {}

  get sample() { return !this.config.googleClientId; }

  private async call(action: string, values: object) {
    if (!this.config.gatewayUrl.startsWith("https://script.google.com/")) throw new Error("The Google Drive connection is not set up correctly.");
    // text/plain keeps this a "simple" request: Apps Script cannot answer a CORS preflight
    const response = await fetch(this.config.gatewayUrl, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, ...values, idToken: this.token }),
    });
    const result = await response.json().catch(() => null);
    if (result?.ok) return result;
    const error: string = result?.error ?? "Could not reach Google Drive.";
    if (/sign-in has expired|Unauthorised|not allowed to open/.test(error)) this.onSignedOut(error);
    throw new Error(/web app cannot/i.test(error) ? "This needs the latest Apps Script. Update Code.gs and deploy a new version." : error);
  }

  private async fetchTables(keys: Key[]): Promise<Table[]> {
    if (this.sample) {
      return keys.map((k) => this.cache.get(k) ?? parseTable(k, new Uint8Array()));
    }
    const names = keys.map((k) => REGISTERS[k][0]);
    const result = await this.call("readRegisters", { names });
    return keys.map((k, i) => parseTable(k, fromB64(result.contentsBase64[names[i]])));
  }

  async load(keys: Key[]): Promise<Partial<Data>> {
    const missing = keys.filter((k) => !this.cache.has(k));
    if (missing.length) (await this.fetchTables(missing)).forEach((t, i) => this.cache.set(missing[i], t));
    return Object.fromEntries(keys.map((k) => [k, this.cache.get(k)!.rows]));
  }

  refresh() {
    if (!this.sample) this.cache.clear();
    this.onChange();
  }

  /**
   * Changes one register: reads the newest copy, applies the change and saves it only if the file is still
   * the version that was read. `change` receives a copy of the rows and returns the new rows.
   */
  update(key: Key, change: (rows: Row[]) => Row[]): Promise<void> {
    const run = async () => {
      for (let attempt = 1; ; attempt++) {
        const [table] = await this.fetchTables([key]);
        const rows = change(table.rows.map((r) => ({ ...r })));
        const bytes = writeTable(table.columns, rows);
        const saved = parseTable(key, bytes);
        if (!this.sample) {
          try {
            await this.call("writeRegister", { name: REGISTERS[key][0], contentBase64: toB64(bytes), expectedMd5: table.hash });
          } catch (e) {
            if (attempt < 3 && /changed in Google Drive/.test((e as Error).message)) continue;
            throw e;
          }
        }
        this.cache.set(key, saved);
        this.onChange();
        return;
      }
    };
    const next = this.queue.then(run);
    this.queue = next.catch(() => {});
    return next;
  }

  async upload(module: "Estate Approvals" | "Estate Projects" | "Berry Project", prefix: string, file: File): Promise<string> {
    if (this.sample) {
      const ref = `gdrive://sample${this.files.size + 1}|${file.name}`;
      this.files.set(ref, file);
      return ref;
    }
    const contentBase64 = toB64(new Uint8Array(await file.arrayBuffer()));
    const result = await this.call("uploadFile", { module, prefix, fileName: file.name, mimeType: file.type || "application/octet-stream", contentBase64 });
    return `gdrive://${result.fileId}|${result.name}`;
  }

  async download(ref: string) {
    let blob: Blob | undefined = this.files.get(ref);
    if (!this.sample) {
      const drive = driveRef(ref);
      const result = await this.call("readAttachment", drive ? { fileId: drive.id } : { fileName: fileName(ref) });
      blob = new Blob([fromB64(result.contentBase64)], { type: result.mimeType });
    }
    if (!blob) throw new Error("The file is not available.");
    saveBlob(blob, fileName(ref));
  }

  /** Deletes a file this app uploaded. Older source documents are protected and left alone. */
  async remove(ref: string) {
    const drive = driveRef(ref);
    if (!drive) return;
    if (this.sample) this.files.delete(ref);
    else await this.call("deleteAttachment", { fileId: drive.id });
  }
}

const driveRef = (ref: string) => {
  const m = /^gdrive:\/\/([^|]+)(?:\|(.*))?$/.exec(ref);
  return m ? { id: m[1], name: m[2] || m[1] } : null;
};
export const fileName = (ref: string) => driveRef(ref)?.name ?? ref.replace(/\\/g, "/").split("/").pop() ?? ref;

export function saveBlob(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

/** Files attached to a record: a JSON list, or the older single name or "a|b" form. */
export function fileList(value: string): string[] {
  const s = (value ?? "").trim();
  if (!s || s.toLowerCase() === "nan") return [];
  try {
    const list = JSON.parse(s);
    if (Array.isArray(list)) return list.map(String).filter((x) => x.trim());
  } catch { /* not a list */ }
  return s.startsWith("gdrive://") ? [s] : s.split("|").filter((x) => x.trim());
}
