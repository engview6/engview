"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/AppShell";
import { fileList, fileName } from "@/lib/store";

export type Option = string | { value: string; label: string };
export type Field = {
  name: string; label: string;
  type?: "text" | "textarea" | "number" | "date" | "select" | "multiselect" | "checkbox" | "file" | "files";
  options?: readonly Option[]; value?: string; placeholder?: string; wide?: boolean;
};
export type Values = { text: Record<string, string>; list: Record<string, string[]>; files: Record<string, File[]> };

const ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png";
const opt = (o: Option) => (typeof o === "string" ? { value: o, label: o } : o);

/** A form that reports problems next to its buttons. `onSave` throws an Error to keep the form open. */
export function Form({ fields, submit, onSave, onDone, extra, children }: {
  fields: Field[]; submit: string; onSave: (v: Values) => Promise<void>; onDone?: () => void;
  extra?: React.ReactNode; children?: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [round, setRound] = useState(0);

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values: Values = { text: {}, list: {}, files: {} };
    for (const f of fields) {
      if (f.type === "file" || f.type === "files") values.files[f.name] = (form.getAll(f.name) as File[]).filter((x) => x.name);
      else if (f.type === "multiselect") values.list[f.name] = form.getAll(f.name) as string[];
      else if (f.type === "checkbox") values.text[f.name] = form.get(f.name) ? "Yes" : "";
      else values.text[f.name] = String(form.get(f.name) ?? "").trim();
    }
    setBusy(true); setError(""); setSaved("");
    try {
      await onSave(values);
      setSaved("Saved."); setRound((r) => r + 1);
      onDone?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={send} key={round}>
      <div className="fields">
        {fields.map((f) => (
          <label key={f.name} className={f.wide || f.type === "textarea" ? "wide" : f.type === "checkbox" ? "check" : ""}>
            {f.type !== "checkbox" && <span>{f.label}</span>}
            {f.type === "textarea" ? <textarea name={f.name} defaultValue={f.value} placeholder={f.placeholder} rows={3} />
              : f.type === "select" ? <select name={f.name} defaultValue={f.value}>{f.options!.map(opt).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
              : f.type === "multiselect" ? <select name={f.name} multiple defaultValue={f.value ? f.value.split("|") : []}>{f.options!.map(opt).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
              : f.type === "checkbox" ? <><input type="checkbox" name={f.name} defaultChecked={f.value === "Yes"} /> <span>{f.label}</span></>
              : f.type === "file" || f.type === "files" ? <input type="file" name={f.name} multiple={f.type === "files"} accept={ACCEPT} />
              : <input type={f.type ?? "text"} name={f.name} defaultValue={f.value} placeholder={f.placeholder} step="any" />}
          </label>
        ))}
      </div>
      {children}
      <div className="actions">
        <button className="primary" type="submit" disabled={busy}>{busy ? "Saving…" : submit}</button>
        {extra}
        <span aria-live="polite">{error ? <span className="bad">{error}</span> : <span className="good">{saved}</span>}</span>
      </div>
    </form>
  );
}

/** A button that asks once more before doing something that cannot be undone. */
export function Danger({ label, question, run }: { label: string; question: string; run: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!asking) return <button type="button" className="danger" onClick={() => { setError(""); setAsking(true); }}>{label}</button>;
  return (
    <span className="confirm">
      <span>{question}</span>
      <button type="button" className="danger" disabled={busy} onClick={async () => {
        setBusy(true); setError("");
        try { await run(); setAsking(false); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
      }}>{busy ? "Deleting…" : "Yes, delete"}</button>
      <button type="button" className="secondary" onClick={() => setAsking(false)}>Cancel</button>
      {error && <span className="bad">{error}</span>}
    </span>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose}>
      <header><h3>{title}</h3><button type="button" className="secondary" onClick={onClose}>Close</button></header>
      {children}
    </dialog>
  );
}

export function Expander({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) {
  return <details className="expander" open={open}><summary>{title}</summary><div>{children}</div></details>;
}

export function Tabs({ tabs, on: chosen, onChange }: { tabs: [string, () => React.ReactNode][]; on?: number; onChange?: (i: number) => void }) {
  const [own, setOwn] = useState(0);
  const on = chosen ?? own;
  const setOn = onChange ?? setOwn;
  return (
    <>
      <div className="tabs" role="tablist">
        {tabs.map(([name], i) => <button type="button" role="tab" aria-selected={i === on} key={name} onClick={() => setOn(i)}>{name}</button>)}
      </div>
      <div role="tabpanel">{tabs[on][1]()}</div>
    </>
  );
}

export function Metrics({ items }: { items: [string, string | number][] }) {
  return <div className="metrics">{items.map(([label, value]) => <div key={label} className="metric"><small>{label}</small><b>{value}</b></div>)}</div>;
}

export type Column<T> = { label: string; get: (row: T) => React.ReactNode; num?: boolean };
export function Table<T>({ columns, rows, onPick, picked, empty = "Nothing to show yet." }: {
  columns: Column<T>[]; rows: T[]; onPick?: (row: T, index: number) => void; picked?: number; empty?: string;
}) {
  if (!rows.length) return <p className="note">{empty}</p>;
  return (
    <div className="table">
      <table>
        <thead><tr>{columns.map((c) => <th key={c.label} className={c.num ? "num" : ""}>{c.label}</th>)}{onPick && <th />}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={picked === i ? "picked" : ""}>
              {columns.map((c) => <td key={c.label} className={c.num ? "num" : ""}>{c.get(r)}</td>)}
              {onPick && <td><button type="button" className="secondary small" onClick={() => onPick(r, i)}>Open</button></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Files({ value, label }: { value: string; label: string }) {
  const store = useStore();
  const [error, setError] = useState("");
  const files = fileList(value);
  return (
    <div className="files">
      <small>{label}: {files.length ? `${files.length} file(s)` : "no file attached"}</small>
      {files.map((ref) => (
        <button type="button" className="secondary small" key={ref} onClick={() => { setError(""); store.download(ref).catch((e: Error) => setError(e.message)); }}>⬇️ {fileName(ref)}</button>
      ))}
      {error && <span className="bad">{error}</span>}
    </div>
  );
}
