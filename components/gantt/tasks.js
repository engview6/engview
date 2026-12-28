// Generated from task_gantt.py by scripts/extract-gantt.mjs
export const html = "<div class=\"tg\"></div>";
export const css = ".tg { color:var(--ev-ink,#18251d); font-family:var(--st-font,\"Source Sans\",sans-serif); font-size:13px; }\nbutton { font:inherit; font-family:\"Inter\",\"Segoe UI\",Arial,sans-serif; cursor:pointer; color:inherit; }\n.strip { display:flex; flex-wrap:wrap; align-items:center; gap:6px 14px; margin:0 0 10px; padding:10px 14px; border:1px solid var(--ev-border,#dce6df); border-radius:14px; background:var(--ev-surface,#fff); box-shadow:0 5px 17px rgba(20,54,33,.045); }\n.pace { border-radius:99px; padding:2px 12px; font-weight:700; background:var(--ev-green,#168447); color:#fff; }\n.pace.bad { background:#c9473b; }\n.warn { font-weight:600; border-left:3px solid #e2a13a; padding-left:8px; }\n.bar-ctl { display:flex; flex-wrap:wrap; gap:8px; margin:0 0 10px; }\n.bar-ctl button { min-height:36px; border-radius:10px; padding:0 14px; font-weight:680; background:var(--ev-surface,#fff); color:var(--ev-green-dark,#0d6034); border:1px solid #cbdacf; }\n.bar-ctl button:hover { border-color:var(--ev-green,#168447); }\n.bar-ctl button[aria-pressed=\"true\"] { background:linear-gradient(135deg,#19894a,#11713d); color:#fff; border-color:var(--ev-green,#168447); box-shadow:0 4px 12px rgba(17,113,61,.12); }\n.bar-ctl .zoom { margin-left:auto; }\nbutton:focus-visible { outline:2px solid var(--ev-green,#168447); outline-offset:-2px; }\n.scroll { overflow-x:auto; border:1px solid var(--ev-border,#dce6df); border-radius:14px; background:var(--ev-surface,#fff); box-shadow:0 5px 17px rgba(20,54,33,.045); }\n.gd { position:relative; --lw:420px; }\n.hd, .grp, .row { display:grid; grid-template-columns:var(--lw) 1fr; width:100%; box-sizing:border-box; }\n.grp, .row { border:0; padding:0; margin:0; background:none; text-align:left; position:relative; z-index:1; }\n.hd { border-bottom:1px solid var(--ev-border,#dce6df); background:var(--ev-green-soft,#e9f5ed); position:relative; z-index:1; }\n.l { position:sticky; left:0; z-index:4; display:flex; align-items:center; gap:8px; padding:6px 10px; min-width:0; background:var(--ev-surface,#fff); border-right:1px solid var(--ev-border,#dce6df); box-sizing:border-box; white-space:nowrap; }\n.hd .l { background:var(--ev-green-soft,#e9f5ed); font-weight:700; }\n.n { flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; }\n.c { flex:none; overflow:hidden; }\n.cp1 { width:44px; text-align:right; } .cs, .cf { width:52px; } .cd { width:34px; text-align:right; }\n.t { position:relative; min-height:32px; }\n.hd .t { min-height:34px; }\n.hd .t span { position:absolute; top:8px; font-weight:700; padding-left:6px; white-space:nowrap; font-size:12px; color:var(--ev-muted,#68776e); }\n.grp, .grp .l { background:#f5faf6; }\n.grp { border-top:1px solid var(--ev-border,#dce6df); }\n.grp small { color:var(--ev-muted,#68776e); margin-left:6px; }\n.row:hover, .row:hover .l { background:#f5faf6; }\n.row.sel, .row.sel .l { background:var(--ev-green-soft,#e9f5ed); }\n.row .l.dn { color:var(--ev-muted,#68776e); }\n.b { position:absolute; top:50%; height:12px; margin-top:-6px; min-width:7px; border-radius:99px; z-index:2; box-sizing:border-box; overflow:hidden; }\n.b i { position:absolute; left:0; top:0; bottom:0; background:rgba(0,0,0,.28); }\n.b.gb { height:7px; margin-top:-3.5px; }\n.base { position:absolute; top:50%; height:3px; margin-top:8px; border-radius:2px; background:#9aa3aa; }\n.sd, .sa { background:var(--ev-green,#168447); } .sp { background:#c9d2cc; } .sk { background:#e2a13a; } .sx { background:#c9473b; }\n.m { position:absolute; top:50%; width:13px; height:13px; margin:-7px 0 0 -7px; transform:rotate(45deg); border:1.5px solid var(--ev-ink,#18251d); box-sizing:border-box; z-index:2; }\n.b.crit, .m.crit { box-shadow:0 0 0 2px var(--ev-ink,#18251d); }\n.tag { flex:none; border-radius:4px; padding:0 4px; font-size:10px; font-weight:700; }\n.tag.cp { background:var(--ev-ink,#18251d); color:#fff; }\n.tag.late { background:#e2a13a; color:#000; }\n.ov { position:absolute; top:35px; bottom:0; left:var(--lw); right:0; pointer-events:none; }\n.ov i { position:absolute; top:0; bottom:0; width:1px; background:var(--ev-border,#dce6df); }\n.ov i.td { width:2px; margin-left:-1px; background:#c9473b; z-index:3; }\n.ov i.td em { position:absolute; top:0; left:50%; transform:translateX(-50%); background:#c9473b; color:#fff; font-style:normal; font-size:10px; font-weight:700; padding:0 6px; border-radius:0 0 6px 6px; }\nsvg { position:absolute; left:0; top:0; pointer-events:none; z-index:3; overflow:visible; }\n.det { position:sticky; left:0; z-index:4; width:min(640px,80vw); box-sizing:border-box; padding:10px 14px; background:#f5faf6; border-top:1px dashed #9fc7ab; border-bottom:1px solid var(--ev-border,#dce6df); }\n.det p { margin:4px 0; white-space:pre-line; }\n.chip { display:inline-block; border-radius:99px; padding:1px 10px; font-weight:700; font-size:12px; margin-left:8px; }\n.chip.sd, .chip.sa, .chip.sx { color:#fff; }\n.none { padding:18px 14px; color:var(--ev-muted,#68776e); }\n.key { display:flex; flex-wrap:wrap; gap:4px 16px; margin-top:8px; font-size:12px; color:var(--ev-muted,#68776e); }\n.key i { display:inline-block; width:14px; height:8px; border-radius:4px; margin-right:5px; }\n.narrow .gd { --lw:190px; }\n.narrow .c { display:none; }\n.compact .gd { --lw:330px; }\n.compact .cd { display:none; }\n";
export function mount ({ parentElement, data }) {
  const root = parentElement.querySelector(".tg");
  if (!root) return;
  const items = (data && data.items) || [];
  const RANGES = { week:["Week",7,2,36], month:["Month",30,7,10], quarter:["3 months",90,14,4], half:["6 months",180,30,2] };
  const NAMES = { d:"Done", a:"Under way", p:"Not started", k:"At risk", x:"Delayed" };
  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const KEY = "engview.taskgantt.range";
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g,
    (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const parse = (s) => { const p = String(s).split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const day = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const num = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
  const nice = (s) => { const d = parse(s); return d.getDate() + " " + MONTHS[d.getMonth()]; };

  const view = root.tgView || (root.tgView = { filter:"all", wide:false, open:"", closed:{}, centred:"" });
  if (!view.range) {
    view.range = "month";
    try { const saved = localStorage.getItem(KEY); if (RANGES[saved]) view.range = saved; } catch (e) {}
  }

  const byId = {};
  items.forEach((i) => { byId[i.id] = i; });

  function state(i, today) {
    if (i.done) return "d";
    const s = num(parse(i.start)), e = num(parse(i.end));
    if (e < today) return "x";
    if (s > today) return "p";
    const expected = (today - s) / (e - s + 1) * 100;
    return expected - i.pct > 20 ? "k" : "a";
  }

  function draw() {
    const now = day(new Date(), 0), today = num(now);
    const cfg = RANGES[view.range];
    const from = day(now, -cfg[2]), to = day(now, cfg[1]);
    const t0 = num(from), t1 = num(to) + 1, span = t1 - t0;
    const at = (n) => (n - t0) / span * 100;
    const place = (s, e) => {
      const l = Math.max(0, at(num(parse(s)))), r = Math.min(100, at(num(parse(e)) + 1));
      return "left:" + l.toFixed(3) + "%;width:" + Math.max(r - l, .5).toFixed(3) + "%";
    };
    const visible = (s, e) => num(parse(s)) < t1 && num(parse(e)) >= t0;
    items.forEach((i) => {
      i.st = state(i, today);
      i.late = !i.done && !i.started && i.pct === 0 && num(parse(i.start)) < today;
    });
    const inWindow = items.filter((i) => visible(i.start, i.end));
    const match = {
      all: () => true, open: (i) => i.st !== "d",
      risk: (i) => i.st === "k" || i.st === "x", done: (i) => i.st === "d",
    };
    const shown = inWindow.filter(match[view.filter]);
    const critCount = items.filter((i) => i.crit && !i.done).length;
    const crit = (i) => critCount > 1 && i.crit && !i.done;

    // progress strip: tasks done against tasks that were due by today
    const n = items.length, done = items.filter((i) => i.done).length;
    const due = items.filter((i) => num(parse(i.end)) <= today).length;
    const ap = Math.round(done * 100 / n), pp = Math.round(due * 100 / n), lateCount = items.filter((i) => i.late).length;
    const pace = pp - ap > 20 ? ["Behind plan", "bad"] : [ap > pp + 5 ? "Ahead of plan" : "On schedule", ""];
    const strip = '<div class="strip"><span class="pace ' + pace[1] + '">' + pace[0] + "</span><span><b>Today (" +
      now.getDate() + " " + MONTHS[now.getMonth()] + ")</b>: " + done + " of " + n + " tasks done (" + ap + "%); " +
      due + (due === 1 ? " was" : " were") + " due by now (" + pp + "%)</span>" +
      (lateCount ? '<span class="warn">' + lateCount + " task" + (lateCount > 1 ? "s" : "") + " should have started</span>" : "") + "</div>";

    const button = (attr, value, pressed, label) =>
      '<button type="button" ' + attr + '="' + value + '" aria-pressed="' + pressed + '">' + label + "</button>";
    const ranges = '<div class="bar-ctl">' + Object.keys(RANGES).map((k) => button("data-range", k, k === view.range, RANGES[k][0])).join("") + "</div>";
    const chips = '<div class="bar-ctl">' + [["all","All"],["open","Open"],["risk","At risk or delayed"],["done","Done"]].map((c) =>
      button("data-filter", c[0], c[0] === view.filter, c[1] + " (" + inWindow.filter(match[c[0]]).length + ")")).join("") +
      '<button type="button" class="zoom" data-zoom="1" aria-pressed="' + view.wide + '">' + (view.wide ? "Zoom out" : "Zoom in") + "</button></div>";

    // date header, grid lines and the Today line
    let head = "", lines = "";
    for (let d = from; d <= to; d = day(d, 1)) {
      let label = null;
      if (span <= 14) label = DAYS[d.getDay()] + " " + d.getDate();
      else if (span <= 61) { if (d.getDay() === 1) label = d.getDate() + " " + MONTHS[d.getMonth()]; }
      else if (d.getDate() === 1) label = MONTHS[d.getMonth()] + (d.getMonth() === 0 ? " " + String(d.getFullYear()).slice(2) : "");
      if (label === null) continue;
      const x = at(num(d)).toFixed(3);
      head += '<span style="left:' + x + '%">' + label + "</span>";
      lines += '<i style="left:' + x + '%"></i>';
    }
    if (at(today) >= 0 && at(today) <= 100) lines += '<i class="td" style="left:' + at(today).toFixed(3) + '%"><em>Today</em></i>';

    const groups = {}, order = [];
    shown.forEach((i) => { if (!groups[i.group]) { groups[i.group] = []; order.push(i.group); } groups[i.group].push(i); });
    const cell = (cls, text) => '<span class="c ' + cls + '">' + text + "</span>";
    let body = "";
    order.forEach((g) => {
      const list = groups[g];
      const s = list.reduce((m, i) => (i.start < m ? i.start : m), "9999"), e = list.reduce((m, i) => (i.end > m ? i.end : m), "0000");
      const worst = list.some((i) => i.st === "x") ? "x" : list.some((i) => i.st === "k") ? "k" : list.every((i) => i.st === "d") ? "d" : "a";
      const closed = !!view.closed[g];
      body += '<button type="button" class="grp" data-group="' + esc(g) + '" aria-expanded="' + !closed + '"><span class="l"><span class="n">' +
        (closed ? "&#9656; " : "&#9662; ") + "<b>" + esc(g) + "</b><small>" + list.filter((i) => i.st === "d").length + "/" + list.length + "</small></span>" +
        cell("cp1", "") + cell("cs", nice(s)) + cell("cf", nice(e)) + cell("cd", "") +
        '</span><span class="t"><span class="b gb s' + worst + '" style="' + place(s, e) + '"></span></span></button>';
      if (closed) return;
      list.forEach((i) => {
        const sel = view.open === i.id;
        const length = num(parse(i.end)) - num(parse(i.start)) + 1;
        let shape = "";
        if (i.base_start && i.base_end && visible(i.base_start, i.base_end))
          shape += '<span class="base" style="' + place(i.base_start, i.base_end) + '"></span>';
        if (i.ms) shape += '<span class="m bar s' + i.st + (crit(i) ? " crit" : "") + '" style="left:' + Math.min(100, Math.max(0, at(num(parse(i.start))))).toFixed(3) + '%"></span>';
        else shape += '<span class="b bar s' + i.st + (crit(i) ? " crit" : "") + '" style="' + place(i.start, i.end) + '"><i style="width:' + (i.done ? 0 : i.pct) + '%"></i></span>';
        body += '<button type="button" class="row' + (sel ? " sel" : "") + '" data-task="' + esc(i.id) + '" aria-expanded="' + sel + '" title="' +
          esc(i.title + " - " + NAMES[i.st] + " (" + nice(i.start) + " to " + nice(i.end) + ")") + '"><span class="l' + (i.done ? " dn" : "") + '"><span class="n">' +
          (i.ms ? "&#9670; " : "") + (i.done ? "&#10003; " : "") + esc(i.title) + "</span>" +
          (crit(i) ? '<span class="tag cp" title="On the critical path">CP</span>' : "") +
          (i.late ? '<span class="tag late" title="Its start date has passed and no work is recorded">LATE START</span>' : "") +
          cell("cp1", i.pct + "%") + cell("cs", nice(i.start)) + cell("cf", nice(i.end)) + cell("cd", length + "d") +
          '</span><span class="t">' + shape + "</span></button>";
        if (sel) {
          const pre = i.pre.filter((p) => byId[p.id]).map((p) => esc(byId[p.id].title) + " (" + esc(p.type) + (p.lag ? (p.lag > 0 ? " +" : " ") + p.lag + "d" : "") + ")");
          const next = items.filter((o) => o.pre.some((p) => p.id === i.id)).map((o) => esc(o.title));
          body += '<div class="det"><b>' + esc(i.title) + '</b><span class="chip s' + i.st + '">' + NAMES[i.st] + "</span>" +
            "<p><b>Start:</b> " + nice(i.start) + " &nbsp; <b>Finish:</b> " + nice(i.end) + " &nbsp; <b>Complete:</b> " + i.pct + "%</p>" +
            "<p><b>Must finish first:</b> " + (pre.join(", ") || "None") + "</p>" +
            (next.length ? "<p><b>Then:</b> " + next.join(", ") + "</p>" : "") +
            (i.note ? "<p><b>Note:</b> " + esc(i.note) + "</p>" : "") + "</div>";
        }
      });
    });

    // fit the chart to the space available; narrower label columns leave more room for the dates
    const room = root.clientWidth || 1000;
    const narrow = room < 700, compact = !narrow && room < 1000;
    const labels = narrow ? 190 : compact ? 330 : 420;
    const width = Math.max(view.wide ? Math.round(room * 1.8) : room - 2, labels + Math.round(span * cfg[3] * (view.wide ? 2.5 : 1)));
    const keep = root.querySelector(".scroll") ? root.querySelector(".scroll").scrollLeft : 0;
    root.classList.toggle("narrow", narrow);
    root.classList.toggle("compact", compact);
    root.innerHTML = strip + ranges + chips +
      '<div class="scroll"><div class="gd" style="min-width:' + width + 'px"><div class="hd"><span class="l"><span class="n">Task</span>' +
      cell("cp1", "Done") + cell("cs", "Start") + cell("cf", "Finish") + cell("cd", "Days") + '</span><span class="t">' + head + "</span></div>" +
      '<div class="ov">' + lines + "</div>" + (body || '<div class="none">Nothing in this period or filter.</div>') + "<svg></svg></div></div>" +
      '<div class="key" aria-hidden="true"><span><i class="sa"></i>On track or done</span><span><i class="sk"></i>At risk</span><span><i class="sx"></i>Delayed or overdue</span>' +
      '<span><i class="sp"></i>Not started</span><span>&#9670; Milestone</span><span>Line with arrow: predecessor link</span><span>Outlined bar / CP: critical path</span><span>Thin grey line: saved baseline</span></div>';

    const scroll = root.querySelector(".scroll");
    const marker = root.querySelector(".ov i.td");
    const stamp = view.range + view.wide;
    if (view.centred !== stamp && marker) { scroll.scrollLeft = Math.max(0, marker.offsetLeft - 130); view.centred = stamp; }
    else scroll.scrollLeft = keep;
    arrows();
  }

  // predecessor links, drawn from the finish (or start) of one bar to the start (or finish) of the next
  function arrows() {
    const gd = root.querySelector(".gd"), svg = gd && gd.querySelector("svg");
    if (!svg) return;
    const base = gd.getBoundingClientRect();
    const box = (el) => { const r = el.getBoundingClientRect(); return { l:r.left - base.left, r:r.right - base.left, y:r.top - base.top + r.height / 2 }; };
    const bar = (id) => Array.from(gd.querySelectorAll(".row")).filter((r) => r.getAttribute("data-task") === id).map((r) => r.querySelector(".bar"))[0];
    let out = '<defs><marker id="tga" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#4c7a5c"/></marker></defs>';
    items.forEach((i) => i.pre.forEach((p) => {
      const A = bar(p.id), B = bar(i.id);
      if (!A || !B) return;
      const a = box(A), b = box(B);
      const x1 = p.type === "SS" || p.type === "SF" ? a.l : a.r;
      const x2 = p.type === "FF" || p.type === "SF" ? b.r : b.l;
      let d;
      if (x2 > x1 + 14) d = "M" + x1 + " " + a.y + "H" + (x1 + 7) + "V" + b.y + "H" + (x2 - 1);
      else {
        const mid = a.y + (b.y >= a.y ? 15 : -15);
        d = "M" + x1 + " " + a.y + "H" + (x1 + 7) + "V" + mid + "H" + (x2 - 9) + "V" + b.y + "H" + (x2 - 1);
      }
      out += '<path d="' + d + '" fill="none" stroke="#4c7a5c" stroke-width="1.4" marker-end="url(#tga)"/>';
    }));
    svg.setAttribute("width", gd.scrollWidth);
    svg.setAttribute("height", gd.scrollHeight);
    svg.innerHTML = out;
  }

  root.onclick = (event) => {
    const hit = event.target.closest("button");
    if (!hit) return;
    if (hit.dataset.range) {
      view.range = hit.dataset.range;
      try { localStorage.setItem(KEY, view.range); } catch (e) {}
    } else if (hit.dataset.filter) view.filter = hit.dataset.filter;
    else if (hit.dataset.zoom) view.wide = !view.wide;
    else if (hit.hasAttribute("data-group")) view.closed[hit.getAttribute("data-group")] = !view.closed[hit.getAttribute("data-group")];
    else if (hit.hasAttribute("data-task")) view.open = view.open === hit.getAttribute("data-task") ? "" : hit.getAttribute("data-task");
    draw();
  };

  // the chart starts inside a hidden tab, so draw again once it has a real width
  root.tgDraw = draw;
  if (!root.tgObserver && window.ResizeObserver) {
    let last = -1;
    root.tgObserver = new ResizeObserver(() => {
      const w = root.clientWidth;
      if (w !== last) { if (last <= 0) root.tgView.centred = ""; last = w; root.tgDraw(); }
    });
    root.tgObserver.observe(root);
  }
  draw();
}
