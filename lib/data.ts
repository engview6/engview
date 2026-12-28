import Papa from "papaparse";
import type { Row } from "./schedule";

export type Config = { googleClientId: string; gatewayUrl: string };
export type Registers = { projects: Row[]; tasks: Row[]; baselines: Row[] };

const FILES: Record<keyof Registers, string> = {
  projects: "project_management_projects.csv",
  tasks: "project_management_tasks.csv",
  baselines: "project_management_baselines.csv",
};
const base = process.env.NEXT_PUBLIC_BASE ?? "";
const parse = (text: string) =>
  Papa.parse<Row>(text.replace(/^\uFEFF/, ""), { header: true, skipEmptyLines: true }).data;

export async function loadConfig(): Promise<Config> {
  const response = await fetch(`${base}/config.json`, { cache: "no-store" });
  return response.json();
}

const collect = (texts: string[]) =>
  Object.fromEntries(Object.keys(FILES).map((key, i) => [key, parse(texts[i])])) as Registers;

/** Made-up data, shown until the site is connected to Google. */
export async function loadSample(): Promise<Registers> {
  return collect(await Promise.all(Object.values(FILES).map(async (n) => (await fetch(`${base}/sample/${n}`)).text())));
}

/** The Apps Script checks the sign-in and the allowed-email list before returning anything. */
export async function loadRegisters(url: string, idToken: string): Promise<Registers> {
  if (!url.startsWith("https://script.google.com/")) throw new Error("The Google Drive connection is not set up correctly.");
  const names = Object.values(FILES);
  // text/plain keeps this a "simple" request: Apps Script cannot answer a CORS preflight
  const response = await fetch(url, {
    method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action: "readRegisters", names, idToken }),
  });
  const result = await response.json().catch(() => null);
  if (!result?.ok) throw new Error(result?.error ?? "Could not read from Google Drive.");
  const decode = (b64: string) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
  return collect(names.map((n) => decode(result.contentsBase64[n])));
}

/** Today in Sri Lanka, as a day number. */
export function today(): number {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date()).split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 864e5;
}
