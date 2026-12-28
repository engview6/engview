// Generated from gantt_chart.py by scripts/extract-gantt.mjs
export const html = "<div class=\"evg\"></div>";
export const css = "/* Matches ui_theme.py: the --ev-* variables are inherited from the page, with the same values as fallbacks. */\n.evg { color:var(--ev-ink,#2b2b2b); font-family:var(--st-font,\"Source Sans\",sans-serif); font-size:14px; }\n.evg:fullscreen { background:var(--ev-canvas,#f6f7f4); padding:24px; overflow:auto; font-size:18px; }\n.head { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:12px; }\n.head h3 { margin:0; padding:0; font-family:var(--st-heading-font,\"Source Sans\",sans-serif); font-size:1.72em; line-height:1.2; font-weight:720; letter-spacing:-.025em; color:var(--ev-ink,#2b2b2b); }\nbutton { font:inherit; font-family:\"Inter\",\"Segoe UI\",Arial,sans-serif; cursor:pointer; min-height:39px; border-radius:10px; font-weight:680; transition:transform .14s ease, box-shadow .14s ease, filter .14s ease; }\n/* primary button, as used across EngView */\n.full, .ranges button[aria-pressed=\"true\"] { background:linear-gradient(135deg,#649225,#4f751c); color:#fff; border:1px solid var(--ev-green,#5d8a22); box-shadow:0 4px 12px rgba(79,117,28,.12); }\n.full { padding:0 16px; }\n.full:hover, .ranges button[aria-pressed=\"true\"]:hover { filter:brightness(.96); transform:translateY(-1px); box-shadow:0 7px 16px rgba(79,117,28,.18); border-color:var(--ev-green-dark,#3f5e16); }\n.ranges { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px; }\n/* secondary button */\n.ranges button { background:var(--ev-surface,#fff); color:var(--ev-green-dark,#3f5e16); border:1px solid #d3ddc6; padding:0 16px; }\n.ranges button:hover { border-color:var(--ev-green,#5d8a22); }\nbutton:focus-visible { outline:2px solid var(--ev-green,#5d8a22); outline-offset:2px; }\n.key { display:flex; flex-wrap:wrap; gap:6px 18px; justify-content:flex-end; margin-bottom:8px; font-size:12px; color:var(--ev-muted,#6b6f66); }\n.key span { display:inline-flex; align-items:center; gap:6px; }\n.key i { display:inline-block; width:22px; height:8px; border-radius:99px; background:var(--ev-green,#5d8a22); }\n.key i.risk { background:#e2a13a; }\n.key i.late { background:#c9473b; }\n.key i.today { width:2px; height:14px; border-radius:0; background:#c9473b; }\n.key i.plan { width:3px; height:13px; border-radius:2px; background:var(--ev-ink,#2b2b2b); }\n/* card, as used for EngView metrics and expanders */\n.board { background:var(--ev-surface,#fff); border:1px solid var(--ev-border,#e2e6dc); border-radius:14px; box-shadow:0 5px 17px rgba(43,43,43,.045); overflow:hidden; --lab:clamp(120px,24%,240px); }\n.row { display:grid; grid-template-columns:var(--lab) 1fr; border-top:1px solid var(--ev-border,#e2e6dc); }\n.row.hd { border-top:0; background:var(--ev-green-soft,#eef5e2); }\n.lab { padding:10px 14px; min-width:0; display:flex; flex-direction:column; justify-content:center; gap:2px; }\n.lab b { line-height:1.2; font-weight:700; overflow-wrap:anywhere; }\n.lab small { color:var(--ev-muted,#6b6f66); font-size:12px; }\n.track { position:relative; min-height:52px; }\n.grid { position:absolute; top:0; bottom:0; border-left:1px solid var(--ev-border,#e2e6dc); }\n.grid span { position:absolute; top:8px; left:6px; font-style:normal; font-size:.8em; font-weight:700; color:var(--ev-muted,#6b6f66); white-space:nowrap; }\n.now { position:absolute; top:0; bottom:0; width:2px; margin-left:-1px; background:#c9473b; z-index:1; }\n.now span { position:absolute; bottom:4px; left:50%; transform:translateX(-50%); font-style:normal; background:#c9473b; color:#fff; font-size:.72em; font-weight:700; padding:1px 8px; border-radius:99px; }\n.grid, .now { font-style:normal; }\n.bar { position:absolute; top:50%; height:16px; margin-top:-8px; border-radius:99px; background:var(--ev-green,#5d8a22); overflow:hidden; }\n.bar.risk { background:#e2a13a; }\n.bar.late { background:#c9473b; }\n.bar i { position:absolute; left:0; top:0; bottom:0; background:rgba(0,0,0,.28); }\n.mark { position:absolute; top:50%; width:3px; height:26px; margin:-13px 0 0 -1px; background:var(--ev-ink,#2b2b2b); border-radius:2px; z-index:2; }\n.none { position:absolute; left:14px; top:50%; transform:translateY(-50%); color:var(--ev-muted,#6b6f66); font-size:12px; }\n.empty { border-top:1px solid var(--ev-border,#e2e6dc); padding:34px 16px; text-align:center; color:var(--ev-muted,#6b6f66); font-size:13px; }\n.empty b { display:block; color:var(--ev-ink,#2b2b2b); font-size:17px; font-weight:740; margin-bottom:4px; }\n";
export function mount ({ parentElement, data }) {
  const root = parentElement.querySelector(".evg");
  if (!root) return;
  const rows = (data && data.rows) || [];
  const RANGES = { week:["Week",7,2], month:["Month",30,7], quarter:["3 months",90,14], half:["6 months",180,30] };
  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const KEY = "engview.gantt.range";
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g,
    (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const day = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const parse = (s) => { const p = String(s).split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  let range = "month";
  try { const saved = localStorage.getItem(KEY); if (RANGES[saved]) range = saved; } catch (e) {}

  function ticks(from, to) {
    const span = Math.round((to - from) / 864e5) + 1;
    const out = [];
    if (span <= 14) {
      for (let d = from; d <= to; d = day(d, 1)) out.push([d, DAYS[d.getDay()] + " " + d.getDate()]);
    } else if (span <= 60) {
      for (let d = from; d <= to; d = day(d, 1)) if (d.getDay() === 1) out.push([d, d.getDate() + " " + MONTHS[d.getMonth()]]);
    } else {
      out.push([from, MONTHS[from.getMonth()] + " " + String(from.getFullYear()).slice(2)]);
      for (let d = new Date(from.getFullYear(), from.getMonth() + 1, 1); d <= to; d = new Date(d.getFullYear(), d.getMonth() + 1, 1))
        out.push([d, MONTHS[d.getMonth()] + (d.getMonth() === 0 ? " " + String(d.getFullYear()).slice(2) : "")]);
    }
    return out;
  }

  function draw() {
    const now = new Date();
    const today = day(now, 0);
    const cfg = RANGES[range];
    const from = day(today, -cfg[2]);
    const to = day(today, cfg[1]);
    const end = day(to, 1);
    const pos = (d) => Math.max(0, Math.min(100, (d - from) / (end - from) * 100));
    const marks = ticks(from, to);
    const grid = (labels) => marks.map((m) =>
      '<i class="grid" style="left:' + pos(m[0]).toFixed(2) + '%">' + (labels ? "<span>" + m[1] + "</span>" : "") + "</i>").join("");
    const line = (tag) => '<i class="now" style="left:' + pos(today).toFixed(2) + '%">' + (tag ? "<span>Today</span>" : "") + "</i>";

    const body = rows.map((r) => {
      let bar = '<span class="none">' + esc(r.start ? "Nothing in this period" : (r.empty || "Nothing in this period")) + "</span>";
      const s = r.start ? parse(r.start) : null;
      const e = r.end ? parse(r.end) : s;
      if (s && s <= to && e >= from) {
        const a = pos(s);
        const b = Math.max(pos(day(e, 1)), a + 1.2);
        const status = r.status === "risk" || r.status === "late" ? r.status : "on";
        bar = '<div class="bar ' + status + '" style="left:' + a.toFixed(2) + "%;width:" + (b - a).toFixed(2) + '%">' +
          '<i style="width:' + Math.max(0, Math.min(100, Number(r.done) || 0)) + '%"></i></div>';
        if (r.planned != null)
          bar += '<i class="mark" style="left:' + (a + (b - a) * Math.max(0, Math.min(100, Number(r.planned))) / 100).toFixed(2) + '%"></i>';
      }
      return '<div class="row"><div class="lab"><b>' + esc(r.name) + "</b><small>" + esc(r.note) +
        '</small></div><div class="track">' + grid(false) + bar + line(false) + "</div></div>";
    }).join("");

    const empty = '<div class="row"><div class="lab"></div><div class="track">' + grid(false) + line(false) + "</div></div>";
    const blank = empty + empty + empty +
      '<div class="empty"><b>No projects on the timeline yet</b>Create a project below and it will appear here.</div>';
    const full = root.getRootNode().fullscreenElement === root || document.fullscreenElement === root;

    root.innerHTML =
      '<div class="head"><h3>Project Timeline</h3>' + (document.fullscreenEnabled ?
        '<button type="button" class="full">' + (full ? "Exit full screen" : "Present full screen") + "</button>" : "") + "</div>" +
      '<div class="ranges" role="group" aria-label="Period shown">' + Object.keys(RANGES).map((k) =>
        '<button type="button" data-range="' + k + '" aria-pressed="' + (k === range) + '">' + RANGES[k][0] + "</button>").join("") + "</div>" +
      '<div class="key" aria-hidden="true"><span><i></i>On track</span><span><i class="risk"></i>At risk</span>' +
        '<span><i class="late"></i>Delayed</span><span><i class="today"></i>Today</span><span>Darker part = done</span>' +
        '<span><i class="plan"></i>Planned progress by today</span></div>' +
      '<div class="board"><div class="row hd"><div class="lab"></div><div class="track">' + grid(true) + line(true) + "</div></div>" +
        (rows.length ? body : blank) + "</div>";
    thin();
  }

  // On narrow screens the date labels would run into each other, so hide the ones that don't fit.
  function thin() {
    const track = root.querySelector(".row.hd .track");
    if (!track) return;
    const edge = track.getBoundingClientRect().right;
    let last = -Infinity;
    track.querySelectorAll(".grid span").forEach((label) => {
      label.style.visibility = "";
      const box = label.getBoundingClientRect();
      if (box.left < last + 4 || box.right > edge) label.style.visibility = "hidden";
      else last = box.right;
    });
  }
  root.evgThin = thin;
  if (!root.evgObserver && window.ResizeObserver) {
    root.evgObserver = new ResizeObserver(() => root.evgThin());
    root.evgObserver.observe(root);
  }

  root.onclick = (event) => {
    const pick = event.target.closest("[data-range]");
    if (pick) {
      range = pick.getAttribute("data-range");
      try { localStorage.setItem(KEY, range); } catch (e) {}
      draw();
      return;
    }
    if (event.target.closest(".full")) {
      if (root.getRootNode().fullscreenElement === root || document.fullscreenElement === root) document.exitFullscreen();
      else if (root.requestFullscreen) root.requestFullscreen().catch(() => {});
    }
  };
  root.onfullscreenchange = draw;
  draw();
}
