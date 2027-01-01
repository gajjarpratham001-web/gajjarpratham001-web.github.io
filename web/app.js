"use strict";
const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)],
  src = $("footer a").href;
const blue = "#2366df",
  teal = "#078778",
  amber = "#c46a20",
  violet = "#7157cd",
  ink = "#183558",
  colors = [blue, teal, violet, amber, ink];
const paths = [
  "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  "M4 21V5h16v16M9 21v-5h6v5M12 7v6M9 10h6M2 21h20",
  "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2",
  "M2 12h5l3-9 4 18 3-9h5",
  "M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M8 14h2M14 14h2M8 17h2",
  "M3 18l6-6 4 3 8-9M15 6h6v6",
  "M3 5v15M3 16h18v4M3 13h18v3M10 13V8h8q3 0 3 5M6 9h1v1H6z",
  "M3 18a10 10 0 1 1 18 0M12 14l5-5M6 14h.1M12 8h.1M18 14h.1",
  "M12 3L2 21h20zM12 10v4M12 17h.1",
  "M12 22Q4 14 4 10a8 8 0 1 1 16 0q0 4-8 12M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  "M3 7h5m5 0h8M3 17h9m5 0h4M8 5h5v4H8zM12 15h5v4h-5z",
  "M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM10 21h4",
  "M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h5",
  "M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-5",
  "M3 3v18h18M8 16v-5M13 16V5M18 16V9",
  "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 7h.1",
  "M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5",
  "M3 20v-2q0-4 5-4t5 4v2M11 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0M16 5q5 2 0 6M16 14q5 0 5 6",
];
const icon = (i) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[i]}"/></svg>`;
const pages = {
  overview: "Executive overview",
  trusts: "Trust benchmarking",
  waits: "A&E waiting times",
  admissions: "Emergency admissions",
  seasonal: "Seasonal demand",
  forecast: "Demand forecasting",
  beds: "Bed capacity",
  pressure: "Operational pressure",
  flags: "Anomaly detection",
  map: "Geography",
  plan: "Resource allocation",
  explain: "Explainable AI",
  reports: "Management reports",
  quality: "Data quality",
  models: "Model performance",
  about: "About & methodology",
};
const groups = {
  0: "Overview",
  4: "Planning",
  8: "Investigation",
  12: "Resources",
};
$("nav").innerHTML = Object.entries(pages)
  .map(
    ([k, v], i) =>
      (groups[i] ? `<h3>${groups[i]}</h3>` : "") +
      `<a href="#${k}">${icon(i)}${v}</a>`,
  )
  .join("");
$("#menu").onclick = $("#shade").onclick = () =>
  document.body.classList.toggle("show");
$("aside").onclick = () => document.body.classList.remove("show");
window.onkeydown = (e) => {
  if (e.key === "Escape") document.body.classList.remove("show");
};
let D,
  end,
  months,
  names,
  areas,
  page,
  queue = [],
  downloads = [],
  map,
  shapes;
const S = {
  region: "England",
  n: 24,
  trend: "Attendances",
  target: 95,
  metric: "Attendances",
  provider: "R0A",
  peer: "R1H",
  sort: "performance",
  min: 5000,
  cohort: "Type 1 reporters",
  focus: "England",
  spec: "acute",
  flag: "All measures",
  severity: "All flags",
  scope: "All areas",
  length: 12,
  category: "performance",
  sites: "Site clusters",
  mapRegion: "England",
  bedScope: "R0A",
  w0: 50,
  w1: 30,
  w2: 20,
  cut: 60,
  change: 10,
  stay: 5,
  capacity: 0,
  budget: 1500,
  goal: 90,
  priority: "None",
  minimum: 0,
  maximum: 1500,
  report: "England",
  stage: "Test",
  dept: "All types",
  q: "",
  band: "All scores",
};
const metrics = {
    Attendances: "attend",
    Admissions: "admit",
    Performance: "performance",
  },
  labels = {
    performance: "Within 4h",
    attend: "Attendances",
    admit: "Admissions",
    dta12: "12h+ waits",
    pressure: "Pressure score",
    daily: "Daily average",
    occupancy: "G&A occupancy",
    predicted: "Forecast visits",
    flagged: "Flagged measures",
    growth: "Annual growth",
  };
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const month = (p) =>
  new Date(p + "-01T12:00:00").toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });
const offset = (p, n) =>
  new Date(Date.UTC(+p.slice(0, 4), +p.slice(5) - 1 + n))
    .toISOString()
    .slice(0, 7);
const fmt = (x, n = 0, u = "") =>
  !Number.isFinite(x)
    ? "—"
    : x.toLocaleString("en-GB", {
        maximumFractionDigits: n,
        minimumFractionDigits: n,
      }) + u;
const pct = (x) => fmt(x, 1, "%"),
  rate = (a, b) => (a != null && b > 0 ? (100 * a) / b : null),
  sign = (x) => (x > 0 ? "+" : ""),
  val = (x, k) =>
    ["growth", "performance", "occupancy", "coverage"].includes(k)
      ? pct(x)
      : fmt(x, k === "pressure" ? 1 : 0);
const sum = (rows, k) => rows.reduce((a, b) => a + b[k], 0),
  by =
    (k, dir = -1) =>
    (a, b) =>
      a[k] == null ? 1 : b[k] == null ? -1 : dir * (a[k] - b[k]),
  uniq = (x) => [...new Set(x)];
const historyFor = (c) =>
  c === "England"
    ? D.england
    : areas.includes(c)
      ? D.regions.filter((r) => r.code === c)
      : D.ae.filter((r) => r.code === c);
const dict = (rows) =>
  Object.fromEntries(rows.map((r) => [r.code, r.code + " · " + r.name]));
const sel = (key, opts, label) =>
  `<select data-key="${key}" title="${label}" aria-label="${label}">${Object.entries(
    Array.isArray(opts) ? Object.fromEntries(opts.map((x) => [x, x])) : opts,
  )
    .map(
      ([k, v]) =>
        `<option value="${esc(k)}" ${String(S[key]) === k ? "selected" : ""}>${esc(v)}</option>`,
    )
    .join("")}</select>`;
const tabs = (k, opts) =>
  `<div class="tabs">${Object.entries(opts)
    .map(
      ([v, l]) =>
        `<button data-key="${k}" data-value="${v}" aria-pressed="${v == S[k]}" class="${v == S[k] ? "on" : ""}">${l}</button>`,
    )
    .join("")}</div>`;
function slider(k, label, min, max, step = 1, suffix = "") {
  return `<label class="range">${label} <b style="float:right">${S[k]}${suffix}</b><input type="range" data-key="${k}" min="${min}" max="${max}" step="${step}" value="${S[k]}"></label>`;
}
const head = (title, sub, filters = "") =>
  `<div class="row head"><div><h2>${title}</h2><small>${sub}</small></div><div class="filters">${filters}</div></div>`;
const box = (t, s, content, f = "") =>
    `<section>${head(t, s, f)}${content}</section>`,
  wrap = (c, ...items) => `<div class="${c}">${items.join("")}</div>`;
const note = (t) => `<div class="note">${icon(15)}<div>${t}</div></div>`,
  empty = (s = "No matching observations. Try widening the filters.") =>
    wrap("empty", s);
function download(rows, label = "Export CSV", file = page) {
  return rows.length
    ? `<button class="button" data-file="${downloads.push({ rows, file }) - 1}">${icon(16)}${label}</button>`
    : "";
}
function exportCSV(i) {
  let { rows, file } = downloads[i],
    keys = Object.keys(rows[0]),
    quote = (v) =>
      '"' +
      (typeof v === "string" && /^[=+@-]/.test(v) ? "'" : "") +
      String(v ?? "").replaceAll('"', '""') +
      '"';
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "\ufeff" +
          [keys, ...rows.map((r) => keys.map((k) => r[k]))]
            .map((row) => row.map(quote).join(","))
            .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = "NHS-Insight-" + file + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function title(sub, f = "", data = [], t = pages[page]) {
  return `<div class="row title"><div><h1>${t}</h1><p>${sub}</p></div><div class="filters">${f}${download(data)}</div></div>`;
}
const card = (i, l, v, sub, c = blue) =>
  `<div class="metric" style="--tone:${c}"><div><i>${icon(i)}</i>${l}</div><strong>${v}</strong><small>${sub}</small></div>`;
const dot = (c) => `<i class="dot" style="--tone:${c}"></i>`;
function bars(
  rows,
  k,
  limit,
  color = blue,
  label = "code",
  format = (x) => val(x, k),
) {
  if (!rows.length) return empty();
  return wrap(
    "bars",
    ...rows.map(
      (r) =>
        `<div><span title="${esc(r[label])}">${esc(r[label])}</span><div class="track"><i style="--tone:${typeof color === "function" ? color(r) : color};width:${Math.min(100, Math.abs((100 * r[k]) / limit)) || 0}%"></i></div><b>${format(r[k])}</b></div>`,
    ),
  );
}
function table(rows, cols, size = 10) {
  if (!rows.length) return empty();
  let keys = Object.keys(cols),
    id = "t" + queue.length;
  queue.push(() => {
    let el = $("#" + id);
    function show(i) {
      el.innerHTML =
        wrap(
          "scroll",
          `<table><thead><tr>${keys.map((k) => "<th>" + (Array.isArray(cols[k]) ? cols[k][0] : cols[k]) + "</th>").join("")}</tr></thead><tbody>${rows
            .slice(i, i + size)
            .map(
              (r) =>
                "<tr>" +
                keys
                  .map(
                    (k) =>
                      "<td>" +
                      (Array.isArray(cols[k])
                        ? cols[k][1](r)
                        : typeof r[k] === "number"
                          ? val(r[k], k)
                          : esc(r[k] ?? "—")) +
                      "</td>",
                  )
                  .join("") +
                "</tr>",
            )
            .join("")}</tbody></table>`,
        ) +
        (rows.length > size
          ? `<div class="pager">${i + 1}–${Math.min(i + size, rows.length)} of ${fmt(rows.length)}<button aria-label="Previous rows" ${i ? "" : "disabled"}>‹</button><button aria-label="Next rows" ${i + size >= rows.length ? "disabled" : ""}>›</button></div>`
          : "");
      el.querySelectorAll("button").forEach(
        (b, j) => (b.onclick = () => show(i + (j ? 1 : -1) * size)),
      );
    }
    show(0);
  });
  return `<div id="${id}"></div>`;
}
const trace = (rows, k, name, color = blue, extra = {}) => ({
  x: rows.map((r) => r.period || r.day),
  y: rows.map((r) => r[k]),
  name,
  type: "scatter",
  mode: rows.length === 1 ? "markers" : "lines",
  line: { color, width: 2.7 },
  marker: { color },
  hovertemplate: "%{y:,.2f}<extra>" + name + "</extra>",
  ...extra,
});
function chart(series, height = 278, opts = {}) {
  let id = "p" + queue.length;
  if (!series.some((s) => s.y.some((x) => x != null))) return empty();
  queue.push(() => {
    let phone = innerWidth < 550;
    Plotly.newPlot(
      id,
      series,
      {
        height: phone ? Math.min(260, height) : height,
        margin: { t: 10, r: 15, b: 35, l: 49 },
        font: { family: "Inter, sans-serif", size: 11, color: "#5b6f86" },
        showlegend: false,
        hovermode: "x unified",
        hoverlabel: { bgcolor: "white" },
        dragmode: false,
        xaxis: {
          showgrid: false,
          nticks: phone ? 4 : 7,
          zeroline: false,
          automargin: true,
        },
        yaxis: {
          gridcolor: "#e8edf4",
          zeroline: false,
          automargin: true,
          nticks: 6,
          ...opts,
        },
        barmode: "stack",
        paper_bgcolor: "transparent",
        plot_bgcolor: "transparent",
      },
      { responsive: true, displayModeBar: false, displaylogo: false },
    );
  });
  return (
    wrap(
      "legend",
      ...series
        .filter((s) => s.name)
        .map((s) => `<span>${dot(s.marker.color)}${esc(s.name)}</span>`),
    ) +
    `<div id="${id}" class="plot" role="img" aria-label="${esc(series.map((s) => s.name).join(", "))}"></div>`
  );
}
const column = (r, k, l, c = blue) => trace(r, k, l, c, { type: "bar" });
function diff(x, y, points = false) {
  if (x == null || y == null || (!points && !y)) return "No comparison";
  let a = points ? x - y : 100 * (x / y - 1);
  return `<span class="${points ? (a >= 0 ? "up" : "down") : "neutral"}">${sign(a)}${fmt(a, 1, points ? " pp" : "%")}</span>`;
}
const periodControl = (list = months, k = "date") =>
  sel(
    k,
    Object.fromEntries([...list].reverse().map((p) => [p, month(p)])),
    "Reporting month",
  );
const measure = () => sel("metric", Object.keys(metrics), "Outcome");
const duration = () => tabs("n", { 12: "1Y", 24: "2Y", 36: "3Y", 1200: "All" });
function cards(x, h) {
  let py = h.find((r) => r.period === offset(x.period, -12)),
    prev = h.find((r) => r.period === offset(x.period, -1));
  return wrap(
    "four",
    ...[
      ["attend", 17, "A&E attendances"],
      ["admit", 6, "Emergency admissions"],
      ["performance", 2, "Within 4 hours"],
      ["dta12", 8, "12h+ admission waits"],
    ].map(([k, i, l], j) =>
      card(
        i,
        l,
        val(x[k], k),
        py && py[k] != null && x[k] != null
          ? diff(x[k], py[k], j === 2) + " vs last year"
          : prev && prev[k] != null && x[k] != null
            ? diff(x[k], prev[k], j === 2) + " vs last month"
            : "No comparable period",
        colors[j],
      ),
    ),
  );
}
const providerCol = [
  "Reporting provider",
  (r) =>
    `<a href="#trusts/${encodeURIComponent(r.code)}">${esc(r.name || names[r.code] || r.code)}</a>`,
];
function story(x, h) {
  let prev = h.find((r) => r.period === offset(x.period, -1));
  return note(
    `<b>${esc(x.name || x.code)} · ${month(x.period)}</b>　${fmt(x.daily)} attendances per day on average. ${prev && x.performance != null && prev.performance != null ? "Four-hour performance changed by " + sign(x.performance - prev.performance) + fmt(x.performance - prev.performance, 2) + " percentage points since " + month(prev.period) + ". " : ""}Timing coverage was ${pct(x.coverage)}. ${x.coverage < 99.99 ? "Check incomplete reporting before comparing rates. " : ""}The 12-hour clock starts at the decision to admit.`,
  );
}
function overview(h, x, regs, filters) {
  let slice = h.slice(-S.n),
    k = metrics[S.trend],
    prior = slice.map((r) => ({
      ...h.find((t) => t.period === offset(r.period, -12)),
      period: r.period,
    })),
    a = rate(x.t1, x.attend),
    b = rate(x.t2, x.attend);
  let ring =
    `<div class="donut" style="background:conic-gradient(${blue} ${a}%,${teal} ${a}% ${a + b}%,${violet} ${a + b}%)"><div><strong>${fmt(x.attend / 1e6, 2)}m</strong><small>Attendances</small></div></div>` +
    ["Major · Type 1", "Specialty · Type 2", "Other · Type 3+"]
      .map((l, i) =>
        wrap(
          "mix row",
          "<span>" + dot(colors[i]) + l + "</span>",
          "<b>" + pct(rate(x["t" + (i + 1)], x.attend)) + "</b>",
        ),
      )
      .join("");
  let bt = D.bed_totals.filter((b) => b.period <= S.date).at(-1);
  return (
    title(
      "Emergency care activity and performance across England",
      filters,
      h,
    ) +
    cards(x, h) +
    wrap(
      "split",
      box(
        "Activity over time",
        S.region + " · Monthly totals and prior-year comparison",
        chart(
          [
            trace(slice, k, S.trend, blue, {
              mode: "lines+markers",
              marker: { size: 5, color: blue },
            }),
            trace(prior, k, "Previous year", teal, {
              line: { dash: "dot", color: teal, width: 2.3 },
            }),
          ].filter((t) => t.y.some(Number.isFinite)),
          250,
          { rangemode: "normal" },
        ) +
          tabs("trend", {
            Attendances: "Attendances",
            Admissions: "Admissions",
          }),
        duration(),
      ),
      box("Department mix", "Share of arrivals by A&E type", ring),
    ) +
    wrap(
      "grid",
      box(
        "Four-hour performance",
        "Timed attendances within four hours by region",
        regs.length
          ? bars([...regs].sort(by("performance")), "performance", 100, (r) =>
              r.code === S.region ? teal : blue,
            )
          : empty("Comparable regional reporting begins in April 2019."),
        '<a href="#waits">Explore ↗</a>',
      ),
      box(
        "Operational indicators",
        S.region + " · " + month(S.date),
        table(
          [
            { label: "Over 4 hours from arrival", v: fmt(x.over4) },
            { label: "Over 4 hours from decision to admit", v: fmt(x.dta4) },
            { label: "Admissions via A&E", v: fmt(x.via) },
            {
              label: "Project pressure score",
              v: fmt(x.pressure, 1, " / 100"),
            },
            {
              label: bt
                ? "England G&A occupancy · quarter to " + month(bt.period)
                : "England G&A occupancy",
              v: bt ? pct(rate(bt.used_acute, bt.open_acute)) : "—",
            },
          ],
          { label: "Measure", v: "Value" },
        ),
        '<a href="#pressure">Details ↗</a>',
      ),
    ) +
    story(x, h)
  );
}
function heat(h, k) {
  let rows = h.filter((r) => r[k] != null),
    lo = Math.min(...rows.map((r) => r[k])),
    hi = Math.max(...rows.map((r) => r[k]));
  return wrap(
    "scroll",
    wrap(
      "heat",
      "<b>Year</b>",
      ...Array.from(
        { length: 12 },
        (_, i) =>
          "<b>" +
          month("2020-" + String(i + 1).padStart(2, "0")).slice(0, 3) +
          "</b>",
      ),
      ...uniq(h.map((r) => r.period.slice(0, 4)))
        .reverse()
        .map(
          (y) =>
            "<b>" +
            y +
            "</b>" +
            Array.from({ length: 12 }, (_, i) => {
              let p = y + "-" + String(i + 1).padStart(2, "0"),
                v = h.find((r) => r.period === p)?.[k],
                u = (v - lo) / Math.max(1, hi - lo);
              return v == null
                ? "<span>—</span>"
                : `<span title="${month(p)} · ${val(v, k)}" style="background:rgba(25,90,192,${0.06 + u * 0.9});color:${u > 0.57 ? "white" : ink}">${k === "daily" ? fmt(v) : pct(v)}</span>`;
            }).join(""),
        ),
    ),
  );
}
function trusts() {
  let k = S.sort,
    active = D.ae.filter((r) => r.period === S.date),
    eligible = (p) =>
      D.ae
        .filter(
          (r) =>
            r.period === p &&
            (S.cohort === "All providers" || r.t1 > 0) &&
            r.attend >= S.min &&
            r.coverage >= 99 &&
            r[k] != null &&
            (S.region === "England" || r.region === S.region),
        )
        .sort(by(k));
  let last = eligible(offset(S.date, -1)),
    rows = eligible(S.date).map((r, i, a) => {
      let j = last.findIndex((b) => b.code === r.code),
        rank = a.findIndex((b) => b[k] === r[k]) + 1;
      return {
        ...r,
        rank,
        previous: j < 0 ? null : last.findIndex((b) => b[k] === last[j][k]) + 1,
        percentile: (100 * a.filter((b) => b[k] <= r[k]).length) / a.length,
      };
    });
  let profile = S.provider,
    peer = S.peer,
    series = [profile, peer].map((c) =>
      historyFor(c).filter((r) => r.period <= S.date),
    ),
    m = metrics[S.metric],
    cur = series[0].at(-1),
    past = series[0].slice(-12),
    avg = sum(past, "daily") / past.length,
    vol = Math.sqrt(
      past.reduce((s, r) => s + (r.daily - avg) ** 2, 0) / past.length,
    );
  let rows2 = [
    ...series.map((s) => s.find((r) => r.period === S.date)),
    D.regions.find((r) => r.period === S.date && r.code === cur?.region),
    D.england.find((r) => r.period === S.date),
  ]
    .filter(Boolean)
    .map((r) => {
      let bed = D.beds
        .filter((b) => b.code === r.code && b.period <= S.date)
        .at(-1);
      return {
        ...r,
        occupancy: bed
          ? pct(rate(bed.used_acute, bed.open_acute)) + " · " + bed.period
          : null,
      };
    });
  return (
    title(
      "Compare reported activity by provider code. Rankings describe a single measure.",
      sel("region", areas, "Ranking region") +
        periodControl() +
        sel(
          "sort",
          Object.fromEntries(
            ["performance", "attend", "admit", "dta12", "growth"].map((k) => [
              k,
              labels[k],
            ]),
          ),
          "Rank by",
        ),
      rows,
    ) +
    box(
      "Peer rankings · " + labels[k],
      "Highest value first · at least 99% timing coverage · previous rank uses the previous month’s own cohort",
      table(
        rows,
        {
          rank: "Rank",
          name: providerCol,
          code: "Code",
          previous: "Prior rank",
          percentile: ["Percentile", (r) => pct(r.percentile)],
          performance: "Within 4h",
          attend: "Visits",
          admit: "Admissions",
          dta12: "12h+ DTA",
          growth: "YoY",
        },
        6,
      ),
      sel("cohort", ["Type 1 reporters", "All providers"], "Provider mix") +
        sel(
          "min",
          {
            0: "Any volume",
            5000: "5,000+ visits",
            10000: "10,000+ visits",
            20000: "20,000+ visits",
          },
          "Minimum volume",
        ),
    ) +
    box(
      "Side-by-side comparison",
      "Profiles are independent of ranking filters. Rows appear only for reported months.",
      table(rows2, {
        code: "Code / area",
        attend: "Visits",
        performance: "Within 4h",
        admit: "Admissions",
        dta12: "12h+ DTA",
        coverage: "Timing coverage",
        occupancy: "G&A · quarter to",
      }) +
        chart(
          series.map((s, i) =>
            trace(
              months
                .filter((p) => p <= S.date)
                .slice(-S.n)
                .map((p) => s.find((r) => r.period === p) || { period: p }),
              m,
              [profile, peer][i],
              colors[i],
            ),
          ),
        ),
      sel("provider", dict(D.providers), "Provider") +
        sel("peer", dict(D.providers), "Comparator") +
        measure() +
        duration(),
    ) +
    note(
      `<b>${esc(names[profile])}</b> · ${series[0].length} reported months through the selected period. Daily demand has a standard deviation of ${fmt(vol)} visits across the last ${past.length} submissions. Differences may reflect case mix, reorganisations and reporting. Rankings cannot establish clinical quality.`,
    ) +
    wrap(
      "grid",
      box(
        "Current outlook · " + profile,
        "Latest snapshot · requires 36 complete, positive months",
        forecastTable(
          D.forecast.filter(
            (r) => r.scope === profile && r.metric === S.metric,
          ),
        ),
      ),
      box(
        "Flags · " + profile,
        "Through selected month",
        flagTable(
          D.anomalies.filter((r) => r.code === profile && r.period <= S.date),
        ),
      ),
    )
  );
}
function waits(h, filters) {
  let j = ["All types", "Type 1", "Type 2", "Type 3+"].indexOf(S.dept),
    s = h.map((r) => {
      let w = j ? r["w" + j] : r.within4,
        o = j ? r["o" + j] : r.over4;
      return {
        period: r.period,
        within: w,
        over: o,
        performance: w == null || o == null ? null : rate(w, w + o),
        reference: S.target,
      };
    }),
    x = s.at(-1),
    streak = 0;
  for (let r of [...s].reverse()) {
    if (r.performance == null || r.performance >= S.target) break;
    streak++;
  }
  return (
    title(
      "From arrival to admission, transfer or discharge",
      filters +
        sel("dept", ["All types", "Type 1", "Type 2", "Type 3+"], "Department"),
      s,
    ) +
    wrap(
      "four",
      card(
        2,
        "Within 4 hours",
        pct(x.performance),
        diff(x.performance, s.at(-2)?.performance, true) + " month on month",
      ),
      card(17, "Within threshold", fmt(x.within), "Timed attendances", teal),
      card(8, "Over 4 hours", fmt(x.over), "From arrival", amber),
      card(
        14,
        "Gap to reference",
        x.performance == null ? "—" : fmt(x.performance - S.target, 1, " pp"),
        "Selected reference · " + S.target + "%",
        violet,
      ),
    ) +
    wrap(
      "split",
      box(
        "Four-hour trend",
        "Percentage of timed attendances",
        chart(
          [
            trace(s.slice(-S.n), "performance", "Within 4h"),
            trace(s.slice(-S.n), "reference", "Reference", amber, {
              line: { color: amber, dash: "dot" },
            }),
          ],
          238,
          { ticksuffix: "%" },
        ),
        duration(),
      ),
      box(
        "Reference line",
        "For comparison only",
        slider("target", "Reference", 50, 100, 1, "%") +
          note(
            streak
              ? streak + " consecutive months below the selected reference."
              : "No active run below the reference.",
          ) +
          "<p>95% is the historical standard. Operational aims can change between periods. Missing submissions are excluded.</p>",
      ),
    ) +
    box(
      "Monthly performance",
      "Darker cells indicate a higher share within four hours. Dashes indicate unavailable data.",
      heat(s, "performance"),
    ) +
    box(
      "Providers · " + month(S.date),
      "All department types · ordered by volume",
      table(
        D.ae
          .filter(
            (r) =>
              r.period === S.date &&
              (S.region === "England" || S.region === r.region),
          )
          .sort(by("attend")),
        {
          name: providerCol,
          attend: "Visits",
          within4: "Within 4h",
          over4: "Over 4h",
          performance: "Within 4h %",
          coverage: "Coverage",
        },
      ),
    )
  );
}
function admissions(h, x, filters) {
  let s = h.slice(-S.n),
    d = D.daily;
  return (
    title(
      "Emergency admission routes and waits after a decision to admit",
      filters,
      h,
    ) +
    wrap(
      "four",
      card(
        6,
        "All admissions",
        fmt(x.admit),
        diff(x.admit, h.at(-2)?.admit) + " vs last month",
      ),
      card(
        3,
        "Via A&E",
        fmt(x.via),
        pct(rate(x.via, x.attend)) + " of visits",
        teal,
      ),
      card(2, "4h+ waits", fmt(x.dta4), "Decision to admission", violet),
      card(8, "12h+ waits", fmt(x.dta12), "Included in 4h+ waits", amber),
    ) +
    wrap(
      "grid",
      box(
        "Admission routes",
        "Monthly counts",
        chart([
          column(s, "via", "Via A&E"),
          column(s, "other", "Other routes", teal),
        ]),
        duration(),
      ),
      box(
        "Decision-to-admit waits",
        "Overlapping thresholds · do not add",
        chart([
          trace(s, "dta4", "Over 4h"),
          trace(s, "dta12", "Over 12h", amber),
        ]),
      ),
    ) +
    box(
      "Winter situation reports · England",
      "Separate daily release · ambulance handover delays",
      chart(
        [
          trace(d, "over30", "Over 30 min"),
          trace(d, "over60", "Over 60 min", teal),
        ],
        210,
      ) +
        table(
          [...d].reverse(),
          {
            day: "Date",
            handovers: "Handovers",
            unknown: "Unknown",
            over60: "Over 60 min",
            critical_open: "Critical beds",
            critical_used: "Occupied",
            diverts: "Diverts",
            stay21: "Stay 21+ days",
          },
          5,
        ),
      download(d, "Daily CSV", "winter"),
    ) +
    story(x, h)
  );
}
function seasonal(h, filters) {
  let m = D.models.models[S.metric],
    st = D.statistics;
  return (
    title(
      "Daily averages account for the different lengths of calendar months",
      filters,
      h,
    ) +
    box(
      "Average daily attendances",
      S.region + " · darker cells indicate more visits per day",
      heat(h, "daily"),
    ) +
    note(
      "England since January 2022 · Kruskal–Wallis H = " +
        fmt(st.kruskal_h, 2) +
        ", p = " +
        fmt(st.kruskal_p, 3) +
        ". " +
        (st.kruskal_p > 0.05
          ? "Limited evidence of differences between calendar months."
          : "Month distributions differ at the 5% level.") +
        " Trends and serial dependence limit this exploratory test.",
    ) +
    box(
      "Seasonal decomposition · England",
      "Robust STL · full series · " + S.metric,
      chart([trace(m.stl, "trend", "Trend")], 180) +
        chart(
          [
            trace(m.stl, "seasonal", "Seasonal effect", teal),
            trace(m.stl, "residual", "Residual", violet),
          ],
          190,
        ),
      measure(),
    )
  );
}
const forecastTable = (a) =>
  table(
    a,
    {
      period: "Period",
      estimate: ["Estimate", (r) => fmt(r.estimate, 1)],
      low: ["Lower", (r) => fmt(r.low, 1)],
      high: ["Upper", (r) => fmt(r.high, 1)],
      model: "Method",
    },
    12,
  );
function forecast() {
  let m = D.models.models[S.metric],
    k = metrics[S.metric],
    h = historyFor(S.focus).slice(-24),
    s = D.forecast
      .filter((r) => r.scope === S.focus && r.metric === S.metric)
      .slice(0, S.length),
    nat = S.focus === "England";
  return (
    title(
      "Estimates from the latest published monthly observations",
      sel(
        "focus",
        {
          ...Object.fromEntries(areas.map((a) => [a, a])),
          ...dict(D.providers),
        },
        "Area or provider",
      ) + measure(),
      s,
    ) +
    box(
      S.metric + " · " + esc(names[S.focus] || S.focus),
      s.length
        ? s[0].model + " · " + s.length + " months ahead"
        : "Insufficient continuous history for this series",
      s.length
        ? chart(
            [
              trace(h, k, "Observed"),
              trace(s, "low", "", teal, {
                line: { width: 0 },
                hoverinfo: "skip",
                hovertemplate: null,
              }),
              trace(s, "high", "Error band", teal, {
                fill: "tonexty",
                fillcolor: "#00887620",
                line: { width: 0 },
                hoverinfo: "skip",
                hovertemplate: null,
              }),
              trace(s, "estimate", "Forecast", teal, { mode: "lines+markers" }),
            ],
            325,
          )
        : empty(
            "Forecasts require 36 consecutive positive observations through the latest period.",
          ),
      nat ? tabs("length", { 3: "3M", 6: "6M", 12: "12M" }) : "",
    ) +
    note(
      nat
        ? `The band uses the 90th percentile of absolute validation errors. It covered ${m.coverage}% of the 12 held-out months. A flat forecast can be the result of model selection. <a href="#models">Compare models ↗</a>`
        : "Three-month seasonal projections repeat the corresponding months a year earlier. Bands use historical seasonal errors. Local projections are independent and may not add to England.",
    ) +
    (s.length
      ? box(
          "Projected values",
          "Performance is expressed in percentage points. Counts are unrounded estimates.",
          forecastTable(s),
        )
      : "")
  );
}
function capacityScope(rows, spec) {
  const valid = rows.filter(
    (r) => r["open_" + spec] > 0 && r["used_" + spec] != null,
  );
  return rate(sum(valid, "used_" + spec), sum(valid, "open_" + spec));
}
function capacityDetail(s, list, spec, x) {
  const local = s
    .filter((r) => r.period <= x.period)
    .map((r) => {
      const b = D.beds.filter(
        (a) =>
          a.period === r.period &&
          (areas.includes(S.bedScope)
            ? a.region === S.bedScope
            : a.code === S.bedScope),
      );
      return { ...r, local: capacityScope(b, spec) };
    });
  const groups = uniq(list.map((r) => r.region))
    .map((code) => ({
      code,
      occupancy: capacityScope(
        list.filter((r) => r.region === code),
        spec,
      ),
    }))
    .sort(by("occupancy"));
  let streak = 0;
  for (let r of [...local].reverse()) {
    if (!(r.local >= 90)) break;
    streak++;
  }
  return wrap(
    "grid",
    box(
      "Reporting regions",
      "Occupancy across reported beds · " + month(x.period),
      groups.length
        ? bars(groups, "occupancy", 100)
        : empty("No available beds in this specialty."),
    ),
    box(
      "Compare occupancy",
      "Quarterly percentages · gaps indicate missing or zero capacity",
      chart(
        [
          trace(local, "occupancy", "England"),
          trace(local, "local", S.bedScope, teal),
        ],
        210,
        { ticksuffix: "%" },
      ) +
        note(
          esc(S.bedScope) +
            " · " +
            streak +
            " consecutive reported quarters at or above 90% through this quarter. This is an illustrative reference. Available beds alone cannot establish staffing capacity.",
        ),
      sel(
        "bedScope",
        {
          ...Object.fromEntries(areas.slice(1).map((a) => [a, a])),
          ...dict(D.beds),
        },
        "Capacity area",
      ),
    ),
  );
}
function beds() {
  let spec = S.spec,
    s = D.bed_totals.map((r) => ({
      period: r.period,
      available: r["open_" + spec],
      used: r["used_" + spec],
      occupancy: rate(r["used_" + spec], r["open_" + spec]),
    })),
    x = s.find((r) => r.period === S.quarter),
    list = D.beds
      .filter((r) => r.period === x.period && r["open_" + spec] > 0)
      .map((r) => ({
        ...r,
        occupancy: rate(r["used_" + spec], r["open_" + spec]),
      }))
      .sort(by("occupancy")),
    d = D.statistics,
    days =
      (Date.parse(offset(x.period, 1) + "-01") -
        Date.parse(offset(x.period, -2) + "-01")) /
      86400000;
  return (
    title(
      "Overnight beds · daily averages for the quarter ending in the selected month",
      sel(
        "spec",
        {
          acute: "General & acute",
          all: "All specialties",
          mental: "Mental illness",
          learning: "Learning disability",
          maternity: "Maternity",
        },
        "Specialty",
      ) +
        periodControl(
          s.map((r) => r.period),
          "quarter",
        ),
      s,
    ) +
    wrap(
      "four",
      card(6, "Available", fmt(x.available), "Average per day"),
      card(17, "Occupied", fmt(x.used), "Average per day", teal),
      card(7, "Occupancy", pct(x.occupancy), "Occupied ÷ available", amber),
      card(
        4,
        "Available bed-days",
        fmt(x.available * days),
        days + " days in quarter",
        violet,
      ),
    ) +
    box(
      "Occupancy · England",
      "Quarterly percentages through " + month(x.period),
      chart(
        [
          trace(
            s.filter((r) => r.period <= x.period),
            "occupancy",
            "Occupancy",
          ),
        ],
        220,
        { ticksuffix: "%" },
      ),
    ) +
    capacityDetail(s, list, spec, x) +
    box(
      "Provider occupancy",
      "Positive capacity only · provider codes reflect reporting at the time",
      table(list, {
        name: "Provider",
        region: "Region",
        ["open_" + spec]: "Available",
        ["used_" + spec]: "Occupied",
        occupancy: "Occupancy",
      }),
      download(list, "Provider CSV", "bed-providers"),
    ) +
    note(
      `Across all ${d.quarters} matched quarters, England general & acute occupancy had a Spearman correlation of ${fmt(d.occupancy_vs_performance, 2)} with four-hour performance and ${fmt(d.occupancy_vs_admissions, 2)} with admissions. These associations do not establish cause.`,
    ) +
    box(
      "General & acute occupancy outlook",
      "England · latest release · quarterly percentages",
      forecastTable(D.forecast.filter((r) => r.metric === "Acute occupancy")),
    )
  );
}
function score(r) {
  let w = S.w0 + S.w1 + S.w2;
  if (!w || [r.performance, r.growth, r.delay_rate].some((x) => x == null))
    return null;
  return (
    (100 *
      [
        (S.target - r.performance) / 40,
        r.delay_rate / 20,
        r.growth / 20,
      ].reduce((a, x, i) => a + Math.max(0, Math.min(1, x)) * S["w" + i], 0)) /
    w
  );
}
function pressure(h, x, regs, filters) {
  let apply = (a) => a.map((r) => ({ ...r, pressure: score(r) })),
    s = apply(h),
    v = score(x),
    list = apply(
      D.ae.filter(
        (r) =>
          r.period === S.date &&
          r.t1 > 0 &&
          (S.region === "England" || r.region === S.region),
      ),
    )
      .filter(
        (r) =>
          r.pressure != null &&
          (S.band === "All scores" || r.pressure >= S.cut),
      )
      .sort(by("pressure"));
  return (
    title(
      "An experimental index of reported pressures · higher scores mean more pressure",
      filters,
      list,
    ) +
    wrap(
      "split reverse",
      box(
        "Index settings",
        "Weights are normalised to 100%",
        slider("w0", "Four-hour shortfall", 0, 100, 5) +
          slider("w1", "12h+ delay rate", 0, 100, 5) +
          slider("w2", "Annual visit growth", 0, 100, 5) +
          slider("target", "Four-hour reference", 50, 100, 1, "%") +
          slider("cut", "Review threshold", 0, 100),
      ),
      box(
        S.region + " · " + fmt(v, 1, " / 100"),
        v == null
          ? "Missing component or zero total weight"
          : v >= S.cut
            ? "Above or at review threshold"
            : "Below review threshold",
        chart(
          [
            trace(s, "pressure", "Index"),
            trace(
              s.map((r) => ({ ...r, cut: S.cut })),
              "cut",
              "Review",
              amber,
            ),
          ],
          270,
          { range: [0, 100] },
        ),
      ),
    ) +
    note(
      "Each component is capped at 1 using a 40 percentage point shortfall, 20 waits over 12 hours per 100 emergency admissions and 20% annual growth. Negative contributions count as zero. All components must be observed. This independent indicator cannot determine safety.",
    ) +
    box(
      "Type 1 reporters",
      "Includes other departments at these providers · complete inputs only",
      table(list, {
        name: providerCol,
        pressure: "Score",
        performance: "Within 4h",
        delay_rate: ["12h+ per 100", (r) => fmt(r.delay_rate, 2)],
        growth: "Visit growth",
      }),
      sel("band", ["All scores", "At or above threshold"], "Score range"),
    )
  );
}
const flagTable = (a) =>
  table(
    a,
    {
      period: "Month",
      metric: "Metric",
      observed: ["Observed", (r) => val(r.observed, r.metric)],
      expected: ["Expected", (r) => val(r.expected, r.metric)],
      severity: "Flag",
    },
    5,
  );
function flags() {
  let list = D.anomalies.filter(
    (r) =>
      (S.scope === "All areas" || S.scope === r.code) &&
      (S.flag === "All measures" || S.flag === r.metric) &&
      (S.severity === "All flags" || r.severity === S.severity) &&
      r.period <= S.date,
  );
  return (
    title(
      "Unexpected changes for investigation · through " + month(S.date),
      periodControl() +
        sel(
          "scope",
          {
            "All areas": "All areas",
            ...Object.fromEntries(areas.map((x) => [x, x])),
            ...dict(D.providers),
          },
          "Scope",
        ) +
        sel(
          "flag",
          {
            "All measures": "All measures",
            attend: "Attendances",
            admit: "Admissions",
            performance: "Within 4h",
            dta12: "12h+ DTA",
          },
          "Metric",
        ) +
        sel("severity", ["All flags", "High", "Review"], "Severity"),
      list,
    ) +
    note(
      "Expected value = same month last year plus the median annual change over the preceding 24 months. Absolute robust z ≥ 3.5 triggers review, ≥ 5 is high. Check revisions, disruptions and changes in provider codes before interpreting a flag.",
    ) +
    box(
      fmt(list.length) + " observations to review",
      "England, regions and Type 1 reporters · changes in performance are percentage points",
      table(
        list,
        {
          period: "Month",
          code: [
            "Area / provider",
            (r) => (names[r.code] ? providerCol[1](r) : esc(r.code)),
          ],
          metric: ["Measure", (r) => labels[r.metric]],
          observed: ["Observed", (r) => val(r.observed, r.metric)],
          expected: ["Expected", (r) => val(r.expected, r.metric)],
          delta: ["Change", (r) => fmt(r.delta, 1)],
          z: ["Robust z", (r) => fmt(r.z, 2)],
          severity: "Flag",
          iqr_check: ["IQR check", (r) => (r.iqr_check ? "Yes" : "No")],
        },
        12,
      ),
    )
  );
}
function geography(regs) {
  const quarter = D.bed_totals.filter((r) => r.period <= S.date).at(-1)?.period;
  const cap = D.beds.filter((r) => r.period === quarter);
  const projections = D.forecast.filter(
    (r) => r.metric === "Attendances" && r.period === offset(end, 1),
  );
  const flags = D.anomalies.filter((r) => r.period === S.date);
  function extra(r) {
    return {
      ...r,
      occupancy: capacityScope(
        cap.filter((b) => b.region === r.code || b.code === r.code),
        "acute",
      ),
      bedPeriod: quarter,
      predicted: projections.find((t) => t.scope === r.code)?.estimate ?? null,
      forecastPeriod: offset(end, 1),
      flagged: flags.filter((t) => t.code === r.code).length,
    };
  }
  regs = regs.map(extra);
  const mapLabel =
    S.category === "occupancy"
      ? "Quarter to " + month(quarter)
      : S.category === "predicted"
        ? month(offset(end, 1)) + " · latest forecast"
        : month(S.date);

  let k = S.category,
    active = D.ae
      .filter(
        (r) =>
          r.period === S.date &&
          (S.mapRegion === "England" || S.mapRegion === r.region),
      )
      .map(extra),
    lookup = Object.fromEntries(active.map((r) => [r.code, r])),
    sites = D.sites.filter(
      (s) =>
        lookup[s.code] &&
        (s.name + " " + s.code + " " + names[s.code])
          .toLowerCase()
          .includes(S.q.toLowerCase()),
    ),
    max = Math.max(...regs.map((r) => r[k]).filter(Number.isFinite)),
    min = Math.min(...regs.map((r) => r[k]).filter(Number.isFinite)),
    scale = ["#c9e4fc", "#91c1f5", "#548ee3", "#275eb6", "#163f84"],
    color = (v) =>
      v == null
        ? "#d0d8e4"
        : scale[Math.min(4, Math.floor((5 * (v - min)) / (max - min || 1)))];
  queue.push(() => {
    map = L.map("map", {
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
      scrollWheelZoom: false,
      maxZoom: 16,
      minZoom: 4,
    });
    map.attributionControl.setPrefix("Leaflet");
    map.attributionControl.addAttribution("ONS · OS © Crown copyright 2024");
    let layer = L.geoJSON(shapes, {
      onEachFeature: (f, l) => {
        let name = f.properties.NHSER24NM,
          r = regs.find((x) => x.code === name);
        l.setStyle({
          color: "#fff",
          weight: 1.4,
          fillColor: color(r?.[k]),
          fillOpacity: 0.95,
        });
        l.bindTooltip(name + " · " + val(r?.[k], k));
        l.bindPopup(
          "<b>" +
            name +
            "</b><br>" +
            labels[k] +
            " · " +
            val(r?.[k], k) +
            "<br>Reporting providers · " +
            fmt(r?.providers),
        );
      },
    }).addTo(map);
    const selected = layer
      .getLayers()
      .find((l) => l.feature.properties.NHSER24NM === S.mapRegion);
    map.fitBounds((selected || layer).getBounds());
    let group = L.markerClusterGroup({
      animate: false,
      maxClusterRadius: 35,
      iconCreateFunction: (c) =>
        L.divIcon({
          html: c.getChildCount(),
          className: "cluster",
          iconSize: [32, 32],
        }),
    });
    if (S.sites === "Site clusters") {
      sites.forEach((s) =>
        group.addLayer(
          L.marker([s.lat, s.lon], {
            title: s.name,
            icon: L.divIcon({
              className: "pin",
              iconSize: [12, 12],
              html: '<div style="border-radius:50%;background:#ed963b;width:100%;height:100%"></div>',
            }),
          }).bindPopup(
            "<b>" +
              esc(s.name) +
              "</b><br>Parent · " +
              esc(names[s.code]) +
              "<br>" +
              labels[k] +
              " at parent · " +
              val(lookup[s.code][k], k) +
              '<br><a href="#trusts/' +
              encodeURIComponent(s.code) +
              '">Open provider ↗</a>',
          ),
        ),
      );
      map.addLayer(group);
      if (S.q && sites.length)
        map.fitBounds(group.getBounds(), {
          animate: false,
          maxZoom: 11,
          padding: [25, 25],
        });
    }
  });
  return (
    title(
      "NHS England reporting regions and directory locations",
      (k === "predicted"
        ? ""
        : periodControl(months.filter((p) => p >= "2019-04"))) +
        sel(
          "category",
          {
            performance: "Within 4h",
            attend: "Attendances",
            admit: "Admissions",
            pressure: "Pressure score",
            occupancy: "G&A occupancy",
            predicted: "Next-month forecast",
            flagged: "Flagged measures",
          },
          "Map measure",
        ) +
        sel("mapRegion", areas, "Zoom and filter sites") +
        sel("sites", ["Site clusters", "Regions only"], "Layer"),
      regs,
    ) +
    wrap(
      "split",
      box(
        "Regional " + labels[k].toLowerCase(),
        mapLabel + " · select a region or cluster",
        '<div class="map" id="map"></div>' +
          wrap(
            "legend",
            val(min, k),
            ...scale.map(dot),
            val(max, k),
            "Grey · unavailable",
          ),
      ),
      box(
        "Across England",
        "Equal-width scale across reported values",
        bars([...regs].sort(by(k)), k, max || 1) +
          (k === "flagged"
            ? note(
                "Counts of flagged measures at each aggregation level. Zero can also reflect insufficient history. Regional flags are computed on regional totals.",
              )
            : "") +
          (S.sites === "Site clusters"
            ? ' <form id="find" class="report"><label>Find a directory site or parent</label><p><input name="q" aria-label="Site or provider" value="' +
              esc(S.q) +
              '" placeholder="Name or provider code"></p><button>Search sites</button> <button type="reset">Clear</button></form><small>' +
              sites.length +
              " linked locations</small>"
            : "") +
          note(
            "Clusters count directory entries. Measures belong to the reporting parent, which may operate several sites. Locations do not establish an emergency service, catchment or patient residence.",
          ),
      ),
    )
  );
}
function simulate() {
  let v = S.change / 100 + 1,
    rows = D.plan.map((r) => {
      let capacity = r.beds * (1 + S.capacity / 100),
        simulated = r.forecast * v,
        required = (((simulated * S.stay) / r.days) * 100) / S.goal,
        gap = Math.max(0, required - capacity);
      return {
        ...r,
        capacity,
        simulated,
        required,
        gap,
        allocated: Math.min(S.minimum, gap),
        weight: (1 + gap / capacity) * (r.region === S.priority ? 2 : 1),
      };
    });
  let left = S.budget - sum(rows, "allocated");
  if (left < -0.00001 || S.maximum < S.minimum) return [];
  let seed = 31;
  for (let r of [...rows].sort(by("weight"))) {
    let a = Math.min(
      Math.max(left, 0),
      Math.min(S.maximum, r.gap) - r.allocated,
    );
    left -= a;
    r.allocated += a;
    r.remaining = r.gap - r.allocated;
    r.equal_remaining =
      r.gap - Math.min(S.maximum, r.gap, S.budget / rows.length);
    r.occupancy =
      (100 * r.simulated * S.stay) / r.days / (r.capacity + r.allocated);
    let draws = Array.from({ length: 2000 }, () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      let u = seed / 4294967296,
        dx = r.high - r.low,
        x =
          u * dx < r.forecast - r.low
            ? r.low + Math.sqrt(u * dx * (r.forecast - r.low))
            : r.high - Math.sqrt((1 - u) * dx * (r.high - r.forecast));
      return Math.max(
        0,
        (((x * v * S.stay) / r.days) * 100) / S.goal - r.capacity - r.allocated,
      );
    }).sort((a, b) => a - b);
    r.p90_gap = draws[1799];
    Object.assign(r, {
      change: S.change,
      stay: S.stay,
      capacityChange: S.capacity,
      goal: S.goal,
      budget: S.budget,
      latestObserved: D.regions.find(
        (a) => a.period === end && a.code === r.region,
      )?.admit,
      priority: S.priority,
      minimum: S.minimum,
      maximum: S.maximum,
    });
  }
  return rows;
}
function plan() {
  let rows = simulate(),
    g = sum(rows, "gap");
  return (
    title(
      "Hypothetical planning exercise · " +
        month(D.plan[0].period) +
        " · bed equivalents",
      '<button id="reset">Reset assumptions</button>',
      rows,
    ) +
    wrap(
      "split reverse",
      box(
        "Scenario inputs",
        "Changes apply to all seven regions",
        slider("change", "Demand change", -25, 50, 1, "%") +
          slider("stay", "Mean stay", 1, 12, 0.5, " days") +
          slider("capacity", "Capacity change", -20, 25, 1, "%") +
          slider("goal", "Occupancy assumption", 70, 100, 1, "%") +
          slider("budget", "Total extra beds", 0, 15000, 100) +
          slider("minimum", "Regional floor", 0, 1000, 50) +
          slider("maximum", "Regional cap", 0, 5000, 100) +
          "<small>Double priority weight</small>" +
          sel("priority", ["None", ...areas.slice(1)], "Priority region"),
      ),
      rows.length
        ? box(
            "Modelled shortfall",
            "Regional seasonal admission projections and G&A capacity from quarter to " +
              month(D.bed_totals.at(-1).period),
            wrap(
              "grid",
              card(6, "Before allocation", fmt(g), "Bed equivalents"),
              card(
                7,
                "After allocation",
                fmt(sum(rows, "remaining")),
                fmt(sum(rows, "allocated")) + " allocated",
                teal,
              ),
            ) +
              chart(
                [
                  column(
                    rows.map((r) => ({ ...r, period: r.region })),
                    "remaining",
                    "Remaining",
                    blue,
                  ),
                  column(
                    rows.map((r) => ({ ...r, period: r.region })),
                    "allocated",
                    "Allocated",
                    teal,
                  ),
                ],
                270,
              ) +
              note(
                "Assumes steady demand from emergency admissions only. Excludes elective activity, staffing, transfers and costs. A value above 100% means assumed demand exceeds modelled capacity. No clinical or staffing recommendation is implied.",
              ),
          )
        : note(
            "Infeasible allocation. Increase the total or regional cap, or reduce the regional floor.",
          ),
    ) +
    (rows.length
      ? box(
          "Regional allocation",
          "Continuous bed equivalents · the equal-share comparison leaves unused shares unassigned",
          table(rows, {
            region: "Region",
            latestObserved: "Latest actual",
            forecast: "Forecast",
            simulated: "Simulation",
            capacity: "Capacity",
            required: "Required",
            allocated: "Added",
            remaining: "Gap",
            equal_remaining: "Equal-share gap",
            occupancy: "Demand / beds",
            p90_gap: "90th pct gap",
          }) +
            note(
              "The linear objective prioritises larger proportional gaps, with an optional double weight. Floors are limited by need. The 90th percentile uses 2,000 triangular draws from the admission band per region. It is a sensitivity test, not a probability of service failure.",
            ),
        )
      : "")
  );
}
function shapDistribution(m, features) {
  const series = features.map((r, i) => {
    let j = m.shap.findIndex((a) => a.feature === r.feature);
    return {
      type: "scatter",
      mode: "markers",
      name: "",
      x: m.points.map((p) => p[j]),
      y: m.points.map((_, k) => 10 - i + (((k * 17) % 29) - 14) * 0.019),
      marker: { size: 5, color: blue, opacity: 0.44 },
      hovertemplate: esc(r.feature) + " · %{x:,.3f}<extra></extra>",
    };
  });
  return chart(series, 370, {
    tickmode: "array",
    tickvals: features.map((_, i) => 10 - i),
    ticktext: features.map((r) => r.feature),
    showgrid: true,
  });
}
function explain() {
  let m = D.models.models[S.metric],
    r = [...m.shap].sort(by("mean"));
  return (
    title("What drove the XGBoost comparison model?", measure(), r) +
    note(
      "The selected forecast uses " +
        m.winner +
        ". These TreeSHAP values explain the XGBoost alternative for " +
        month(offset(end, 1)) +
        " only. They show model associations and cannot establish causes.",
    ) +
    wrap(
      "grid",
      box(
        "Global importance",
        "Mean absolute SHAP value across fitting rows",
        bars(r, "mean", r[0].mean, blue, "feature", (v) =>
          fmt(v, S.metric === "Performance" ? 3 : 0),
        ),
      ),
      box(
        "Next-month explanation",
        "Baseline " +
          fmt(m.expected, 2) +
          " → XGBoost estimate " +
          fmt(m.xgb, 2),
        bars(
          r,
          "contribution",
          Math.max(...r.map((x) => Math.abs(x.contribution))),
          (x) => (x.contribution >= 0 ? teal : amber),
          "feature",
          (x) => sign(x) + fmt(x, S.metric === "Performance" ? 3 : 0),
        ) +
          note(
            "Bar lengths show absolute size. Teal adds to the baseline and orange subtracts from it.",
          ),
      ),
    ) +
    box(
      "SHAP distribution",
      "Each dot represents one training month. Values left of zero reduce the estimate. Vertical offsets separate overlapping dots.",
      shapDistribution(m, r),
    ) +
    box(
      "Feature values",
      "Contributions are additive before bounds",
      table(
        r,
        {
          feature: "Feature",
          value: ["Input", (r) => fmt(r.value, 4)],
          contribution: ["Contribution", (r) => fmt(r.contribution, 4)],
        },
        12,
      ),
    )
  );
}
function models() {
  let m = D.models.models[S.metric],
    list = Object.entries(m[S.stage.toLowerCase()])
      .map(([name, x]) => ({ name, ...x }))
      .sort(by("mae", 1));
  return (
    title(
      "Chronological validation and independent test window · England",
      measure(),
      list,
    ) +
    note(
      `<b>${m.winner}</b> was selected on validation MAE over three overlapping 12-month horizons from ${month(m.validationStart)}. The final 12 months were held out. Revised releases may differ from the data originally available.`,
    ) +
    box(
      "Test predictions",
      month(m.testStart) +
        " – " +
        month(end) +
        " · " +
        pct(m.coverage) +
        " empirical band coverage",
      chart(
        [
          trace(m.backtest, "actual", "Observed"),
          trace(m.backtest, "prediction", "Selected", teal),
          trace(m.backtest, "naive", "Seasonal naive", amber, {
            line: { color: amber, dash: "dot" },
          }),
        ],
        235,
      ),
      download(m.backtest, "Backtest CSV", "backtest"),
    ) +
    box(
      "Model comparison",
      "Lower errors are better · MAE and RMSE in the original units · performance in percentage points",
      table(list, {
        name: "Method",
        ...Object.fromEntries(
          ["mae", "rmse", "mase", "wape"].map((k) => [
            k,
            [k.toUpperCase(), (r) => fmt(r[k], 3, k === "wape" ? "%" : "")],
          ]),
        ),
      }),
      tabs("stage", { Test: "Test", Validation: "Validation" }),
    )
  );
}
function reports() {
  let h = historyFor(S.report),
    x = h.at(-1);
  return (
    title(
      "Review a reporting area or download the latest national pack",
      sel(
        "report",
        {
          ...Object.fromEntries(areas.map((x) => [x, x])),
          ...dict(D.providers),
        },
        "Report scope",
      ) + '<button onclick="window.print()">Print / PDF</button>',
      h,
    ) +
    box(
      "Downloads · England",
      month(end) + " · prepared from the published snapshot",
      ["management.pdf", "management.xlsx", "bi-tables.zip", "forecasts.csv"]
        .map((f, i) =>
          wrap(
            "report row",
            "<b>" +
              [
                "Monthly management report · PDF",
                "Analysis workbook · Excel",
                "Analytical tables · CSV and Parquet",
                "All projections · CSV",
              ][i] +
              '</b><a download href="reports/' +
              f +
              '">Download ↓</a>',
          ),
        )
        .join(""),
    ) +
    story(x, h) +
    cards(x, h) +
    wrap(
      "grid",
      box(
        "Last 12 submissions",
        "Monthly attendances",
        chart([trace(h.slice(-12), "attend", "Visits")], 210),
      ),
      box(
        "Within four hours",
        "Timed arrivals only",
        chart([trace(h.slice(-12), "performance", "Performance", teal)], 210, {
          ticksuffix: "%",
        }),
      ),
    ) +
    box(
      "Latest projections · " + esc(S.report),
      "Attendance estimates at the current release",
      forecastTable(
        D.forecast.filter(
          (r) => r.scope === S.report && r.metric === "Attendances",
        ),
      ),
    ) +
    box(
      "Review items",
      "Most recent flags for this area",
      flagTable(D.anomalies.filter((r) => r.code === S.report)),
    )
  );
}
function quality() {
  let q = D.quality.quality,
    ds = D.reconciliation.filter((r) => r.feed === "time series");
  return (
    title(
      "Source coverage and reconciliation · snapshot built " +
        D.models.trained.slice(0, 10),
      '<a href="' + src + '/docs/sources.json">Release manifest ↗</a>',
      D.reconciliation,
    ) +
    wrap(
      "four",
      card(12, "Public inputs", D.quality.files, "Content fingerprints"),
      card(
        13,
        "Provider-months",
        fmt(q[0].accepted),
        q[0].codes + " A&E codes",
        teal,
      ),
      card(
        6,
        "Provider-quarters",
        fmt(q[1].accepted),
        q[1].codes + " bed codes",
        violet,
      ),
      card(4, "Daily reports", D.daily.length, "Winter returns", amber),
    ) +
    box(
      "Pipeline checks",
      "Component exceptions retain the valid parts of a record",
      table(q, {
        feed: "Feed",
        start: "First",
        end: "Last",
        rows: "Read",
        accepted: "Retained",
        componentRows: "Component issues",
        duplicates: "Duplicates",
        quarantined: "Quarantined",
      }),
    ) +
    note(
      "One empty row was excluded. Two early Type 1 timing pairs and 21 mental illness bed pairs were set to missing. Missing timing figures, including trial periods, are never imputed as zero.",
    ) +
    box(
      "National reconciliation",
      "Published time series minus provider sum · the two Type 1 exceptions affect components only",
      table([...ds].reverse(), {
        period: "Month",
        attend: "Visits",
        admit: "Admissions",
        within4: "Within 4h",
        over4: "Over 4h",
        dta4: "DTA 4h",
        dta12: "DTA 12h",
        w1: "Type 1 within",
        o1: "Type 1 over",
      }),
    ) +
    wrap(
      "grid",
      ...q.map((r) =>
        box(
          "Missing values · " + r.feed,
          "As profiled during ingestion",
          table(
            Object.entries(r.missing).map(([field, count]) => ({
              field,
              count,
              share: r.missingPct[field],
            })),
            {
              field: "Field",
              count: "Missing",
              share: ["Share", (r) => fmt(r.share, 2, "%")],
            },
          ),
        ),
      ),
    )
  );
}
function about() {
  return (
    title("Independent educational project by Pratham Gajjar") +
    note(
      "Aggregate public statistics only. No NHS affiliation. This tool cannot assess individual hospitals’ clinical quality or guide patient care.",
    ) +
    box(
      "Reading the measures",
      "England only",
      '<div class="text"><p>Visits count attendances and may include multiple visits by one person. Emergency admissions include other routes. Four-hour performance divides completed attendances within four hours by all timed attendances. Waiting after a decision to admit has a different starting point.</p><p>Totals use the national series. Regional figures sum providers by their reported region from April 2019. Codes can change after mergers. Earlier codes remain distinct. A reporting provider is not necessarily an NHS trust.</p><p>Overnight occupancy uses occupied divided by available beds. Quarterly and daily datasets have different coverage. Winter snapshots are shown separately. G&A means general and acute. DTA means decision to admit.</p><p>Forecasts, flags, review thresholds and scenarios are project estimates. No patient-level data is used. This static release has no connection to live hospital systems.</p></div>',
    ) +
    box(
      "Data and methods",
      "Reproducible source code and release records",
      '<div class="text"><a href="' +
        src +
        '">Project documentation and methods ↗</a><p><a href="' +
        src +
        '/docs/sources.json">Source files, hashes and dates ↗</a></p><p>Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>. NHS England monthly A&E, KH03 and winter returns. Hospital locations from NHS.UK. NHS England regions from ONS Geography, January 2024. Contains National Statistics and OS data © Crown copyright and database right 2024.</p></div>',
    )
  );
}
function render() {
  if (page === "map" && S.category === "predicted") S.date = end;
  if (map) {
    map.remove();
    map = null;
  }
  all(".plot").forEach((el) => Plotly.purge(el));
  queue = [];
  downloads = [];
  if ((page === "map" || S.region !== "England") && S.date < "2019-04")
    S.date = "2019-04";
  let h = historyFor(S.region).filter((r) => r.period <= S.date),
    x = h.at(-1),
    regs = D.regions.filter((r) => r.period === S.date),
    filters =
      sel("region", areas, "Area") +
      periodControl(
        S.region === "England" ? months : months.filter((p) => p >= "2019-04"),
      );
  const handlers = {
    overview: () => overview(h, x, regs, filters),
    trusts,
    waits: () => waits(h, filters),
    admissions: () => admissions(h, x, filters),
    seasonal: () => seasonal(h, filters),
    forecast,
    beds,
    pressure: () => pressure(h, x, regs, filters),
    flags,
    map: () => geography(regs),
    plan,
    explain,
    reports,
    quality,
    models,
    about,
  };
  $("#view").innerHTML = handlers[page]();
  queue.forEach((fn) => fn());
  all("[data-key]").forEach((el) => {
    let key = el.dataset.key;
    if (el.type === "range")
      el.oninput = () => (el.previousElementSibling.textContent = el.value);
    el[el.tagName === "BUTTON" ? "onclick" : "onchange"] = () => {
      let v = el.dataset.value ?? el.value;
      S[key] = typeof S[key] === "number" ? Number(v) : v;
      render();
      $(
        '#view [data-key="' +
          key +
          '"]' +
          (el.tagName === "BUTTON" ? "[aria-pressed=true]" : ""),
      )?.focus({ preventScroll: true });
    };
  });
  all("[data-file]").forEach(
    (b) => (b.onclick = () => exportCSV(b.dataset.file)),
  );
  if ($("#find")) {
    $("#find").onsubmit = (e) => {
      e.preventDefault();
      S.q = e.target.q.value.trim();
      render();
    };
    $("#find").onreset = () => {
      S.q = "";
      render();
    };
  }
  if ($("#reset"))
    $("#reset").onclick = () => {
      Object.assign(S, {
        change: 10,
        stay: 5,
        capacity: 0,
        budget: 1500,
        goal: 90,
        priority: "None",
        minimum: 0,
        maximum: 1500,
      });
      render();
    };
}
function route() {
  let [p, code] = location.hash.slice(1).split("/");
  page = Object.hasOwn(pages, p) ? p : "overview";
  if (page === "trusts" && Object.hasOwn(names, code)) {
    S.provider = code;
    if (S.peer === code) S.peer = code === "R0A" ? "R1H" : "R0A";
  }
  all("nav a").forEach((a) =>
    a.hash === "#" + page
      ? a.setAttribute("aria-current", "page")
      : a.removeAttribute("aria-current"),
  );
  $("#current").textContent = pages[page];
  document.title = pages[page] + " · NHS Insight";
  render();
  window.scrollTo(0, 0);
}
async function init() {
  try {
    let [r, g] = await Promise.all([
      fetch("insight.json.gz"),
      fetch("regions.json"),
    ]);
    if (!r.ok || !g.ok) throw Error("Release not found");
    let b = await r.blob();
    D = await new Response(
      new Uint8Array(await b.slice(0, 2).arrayBuffer())[0] === 31
        ? b.stream().pipeThrough(new DecompressionStream("gzip"))
        : b,
    ).json();
    shapes = await g.json();
    names = Object.fromEntries(D.providers.map((r) => [r.code, r.name]));
    months = D.england.map((r) => r.period);
    areas = ["England", ...D.plan.map((r) => r.region)];
    S.date = end = months.at(-1);
    S.quarter = D.bed_totals.at(-1).period;
    $("#fresh").textContent = "A&E through " + month(end);
    window.onhashchange = route;
    route();
  } catch (e) {
    $("#view").innerHTML = empty(
      "Unable to load the release. Check your connection and refresh in a current browser.",
    );
    console.error(e);
  }
}
init();
