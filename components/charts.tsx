const COLOURS = ["#649225", "#87bb40", "#2b2b2b", "#c98a12", "#7f8c6a", "#b5d585", "#a8462f", "#c9cdc0"];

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
