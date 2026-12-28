const COLOURS = ["#168447", "#4a91c7", "#e2a13a", "#c9473b", "#7a5fb5", "#2aa6a0", "#8a9a2f", "#aab8af"];

export function Donut({ slices, format }: { slices: [string, number][]; format: (n: number) => string }) {
  const total = slices.reduce((s, [, v]) => s + v, 0);
  if (!total) return null;
  let at = 0;
  const stops = slices.map(([, v], i) => { const from = at; at += (v / total) * 100; return `${COLOURS[i % 8]} ${from}% ${at}%`; });
  return (
    <div className="donut">
      <div role="img" aria-label="Share of the revised budget by line item" style={{ background: `conic-gradient(${stops.join()})` }} />
      <ul>{slices.map(([name, v], i) => <li key={i}><i style={{ background: COLOURS[i % 8] }} />{name}: {format(v)} ({((v / total) * 100).toFixed(1)}%)</li>)}</ul>
    </div>
  );
}

export function Bars({ rows, format }: { rows: { label: string; value: number; second?: number; text?: string }[]; format: (n: number) => string }) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.value, r.second ?? 0]));
  return (
    <div className="bars">
      {rows.map((r, i) => (
        <div className="bar-row" key={i}>
          <span>{r.label}</span>
          <span><i style={{ width: `${(r.value / max) * 100}%` }} />{r.second !== undefined && <i className="alt" style={{ width: `${(r.second / max) * 100}%` }} />}</span>
          <span className="num">{r.text ?? (r.second !== undefined ? `${format(r.value)} / ${format(r.second)}` : format(r.value))}</span>
        </div>
      ))}
    </div>
  );
}
