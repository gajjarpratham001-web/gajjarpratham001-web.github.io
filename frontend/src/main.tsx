import { createRoot } from "react-dom/client";
import { useState, useEffect, lazy, Suspense } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bike,
  BusFront,
  CalendarDays,
  ChartNoAxesCombined,
  ChartSpline,
  ChevronRight,
  Clock3,
  Database,
  Download,
  GitFork,
  Info,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Moon,
  PanelLeft,
  Route,
  ScanSearch,
  SlidersHorizontal,
  Sun,
  TrainFront,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";
import {
  compact,
  date,
  fmt,
  load,
  repository,
  sum,
  total,
  weekday,
  week,
  avg,
  type Day,
  type Pulse,
  type Station,
  palette,
} from "./data";
import {
  Card,
  Chart,
  Kpi,
  Select,
  Switch,
  Table,
  Export,
  Bars,
  Note,
} from "./ui";
import "./style.css";
const Explore = lazy(() => import("./Explore"));
const pages = [
  ["overview", "Executive overview", LayoutDashboard],
  ["map", "Transport map", MapIcon],
  ["demand", "Passenger demand", BarChart3],
  ["peaks", "Peak hours", Clock3],
  ["forecast", "Demand forecast", ChartSpline],
  ["cycles", "Santander Cycles", Bike],
  ["redistribution", "Bike redistribution", Route],
  ["services", "Service disruptions", TriangleAlert],
  ["anomalies", "Anomaly detection", ScanSearch],
  ["simulator", "Scenario simulator", SlidersHorizontal],
  ["network", "Journey network", GitFork],
  ["reports", "Reports & exports", Download],
  ["quality", "Data quality", Database],
  ["models", "Model performance", ChartNoAxesCombined],
  ["about", "About LondonPulse", Info],
] as const;
const groups: Record<number, string> = {
  0: "Dashboard",
  2: "Demand analysis",
  5: "Operations",
  11: "Resources",
};
const index = () =>
  Math.max(
    0,
    pages.findIndex((p) => p[0] === location.hash.slice(1)),
  );
function App() {
  const [page, setPage] = useState(index),
    [menu, setMenu] = useState(false),
    [fold, setFold] = useState(false),
    [dark, setDark] = useState(localStorage.getItem("lp") === "dark");
  const [data, setData] = useState<Pulse>(),
    [stations, setStations] = useState<Station[]>(),
    [error, setError] = useState(false);
  useEffect(() => {
    Promise.all([load("pulse"), load("stations")])
      .then(([d, s]) => {
        if (!d?.history?.length || !s?.length) throw Error();
        setData(d);
        setStations(s);
      })
      .catch(() => setError(true));
    const update = () => {
      setPage(index());
      setMenu(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("lp", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    document.title = pages[page][1] + " · LondonPulse";
  }, [page]);
  if (!data || !stations)
    return (
      <div className="loading">
        <img width="48" src="./icon.svg" />
        <h2>{error ? "Transport data unavailable" : "Loading LondonPulse…"}</h2>
        {error && <button onClick={() => location.reload()}>Try again</button>}
      </div>
    );
  const section =
    groups[
      Object.keys(groups)
        .map(Number)
        .filter((i) => i <= page)
        .at(-1)!
    ];
  return (
    <div className={"layout " + (menu ? "open " : "") + (fold ? "fold" : "")}>
      {menu && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <aside>
        <div className="brand">
          <img width="35" src="./icon.svg" alt="" />
          <span>
            London<em>Pulse</em>
          </span>
          <button
            className="mobile plain"
            onClick={() => setMenu(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>
        <nav>
          {pages.map(([slug, name, Icon], i) => (
            <div key={slug}>
              {groups[i] && <h4>{groups[i]}</h4>}
              <a
                href={"#" + slug}
                title={name}
                aria-current={page === i ? "page" : undefined}
                onClick={() => setMenu(false)}
              >
                <Icon size={18} strokeWidth={1.85} />
                <span>{name}</span>
              </a>
            </div>
          ))}
        </nav>
        <a className="source" title="Data quality" href="#quality">
          <Database size={17} />
          <span>
            Historical dataset<small>Powered by TfL Open Data</small>
          </span>
        </a>
      </aside>
      <main>
        <header>
          <div className="flex">
            <button
              className="plain desktop"
              aria-label="Toggle sidebar"
              onClick={() => setFold(!fold)}
            >
              <PanelLeft size={18} />
            </button>
            <button
              className="plain mobile"
              aria-label="Open menu"
              onClick={() => setMenu(true)}
            >
              <Menu size={21} />
            </button>
            <span className="crumb desktop">{section}</span>
            <ChevronRight size={15} className="desktop" />
            <b>{pages[page][1]}</b>
          </div>
          <div className="flex">
            <a className="status desktop" href="#quality">
              <i />
              Historical data
            </a>
            <button
              className="plain"
              aria-label="Toggle theme"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <a className="profile" href="#about" title="About Pratham Gajjar">
              PG
            </a>
          </div>
        </header>
        <div className="content" key={page}>
          <Suspense fallback={<p>Loading view…</p>}>
            {page === 0 || page === 2 ? (
              <Overview data={data} stations={stations} deep={page === 2} />
            ) : (
              <Explore
                data={data}
                stations={stations}
                title={pages[page][1]}
                page={page}
              />
            )}
          </Suspense>
          <footer>
            <span>
              Powered by TfL Open Data · Independent analysis by Pratham Gajjar
            </span>
            <a href={repository} target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight size={14} />
            </a>
          </footer>
        </div>
      </main>
    </div>
  );
}
function aggregate(rows: Day[], period: string) {
  const data = new Map<string, Day>();
  for (const row of rows) {
    const t = new Date(row.date);
    if (period === "Weekly") t.setUTCDate(t.getUTCDate() - weekday(row.date));
    if (period === "Monthly") t.setUTCDate(1);
    const key = t.toISOString().slice(0, 10);
    const a = data.get(key) || { date: key, bus: 0, tube: 0, total: 0 };
    for (const k of ["bus", "tube", "total"] as const) a[k] += row[k];
    data.set(key, a);
  }
  return [...data.values()];
}
function Overview({
  data,
  stations,
  deep,
}: {
  data: Pulse;
  stations: Station[];
  deep: boolean;
}) {
  const h = data.history;
  const [range, setRange] = useState(deep ? "Last 90 days" : "Last 28 days"),
    [start, setStart] = useState(h.at(-28)!.date),
    [end, setEnd] = useState(h.at(-1)!.date);
  const [period, setPeriod] = useState("Daily"),
    [mode, setMode] = useState("All modes"),
    [day, setDay] = useState("All days"),
    [borough, setBorough] = useState("All boroughs"),
    [station, setStation] = useState(""),
    [line, setLine] = useState("All lines");
  const n = parseInt(range.split(" ")[1]) || h.length;
  const first =
    range === "Custom" ? h.findIndex((a) => a.date >= start) : h.length - n;
  const last =
    range === "Custom" ? h.findLastIndex((a) => a.date <= end) : h.length - 1;
  const match = (a: Day) => day === "All days" || week[weekday(a.date)] === day;
  const selected = h.slice(first, last + 1).filter(match),
    prev = h
      .slice(Math.max(0, first - (last - first + 1)), first)
      .filter(match);
  const metric = mode === "Tube" ? "tube" : mode === "Bus" ? "bus" : "total";
  const cols = ["total", "bus", "tube"] as const;
  const sums = cols.map((k) => sum(selected.map((a) => a[k])));
  const values = selected.map((a) => a[metric]);
  const trend = aggregate(selected, period);
  const days = new Set(selected.map((d) => d.date));
  const ranking = stations
    .filter(
      (s) =>
        (borough === "All boroughs" || s.borough === borough) &&
        (line === "All lines" || s.lines?.includes(line)) &&
        s.name.toLowerCase().includes(station.toLowerCase()),
    )
    .map((s) => {
      const a = s.entries
        .slice(first, last + 1)
        .map((v, i) => (days.has(h[first + i]?.date) ? v : -1));
      return {
        name: s.name,
        borough: s.borough || "Unassigned",
        entries: total(a),
        exits: total(
          s.exits.slice(first, last + 1).filter((_, i) => a[i] >= 0),
        ),
        days: a.filter((v) => v >= 0).length,
      };
    })
    .sort((a, b) => b.entries - a.entries);
  const bad = [
    ...new Set(data.lines.filter((l) => l.code !== 10).map((l) => l.line)),
  ];
  const share = (100 * sums[1]) / sums[0];
  const invalid =
    first < 0 ||
    last < first ||
    !selected.length ||
    (range === "Custom" &&
      (!start || !end || start < h[0].date || end > h.at(-1)!.date));
  return (
    <>
      <div className="title row">
        <div>
          <h1>{deep ? "Passenger demand" : "Executive overview"}</h1>
          <p>
            {deep
              ? "Explore Tube and bus journeys by travel date."
              : "London transport demand and service performance."}
          </p>
        </div>
        <div className="flex">
          <label className="date">
            <CalendarDays size={16} />
            <Select
              label="Date range"
              options={[
                "Last 7 days",
                "Last 28 days",
                "Last 90 days",
                "Last 365 days",
                "All dates",
                "Custom",
              ]}
              value={range}
              set={setRange}
            />
          </label>
          <Export
            name="demand"
            rows={
              invalid
                ? []
                : selected.map((d) =>
                    mode === "All modes"
                      ? d
                      : { date: d.date, [metric]: d[metric] },
                  )
            }
          />
        </div>
      </div>
      {(range === "Custom" || deep) && (
        <div className="filters">
          {range === "Custom" && (
            <>
              <input
                aria-label="Start date"
                type="date"
                value={start}
                min={h[0].date}
                max={h.at(-1)!.date}
                onChange={(e) => setStart(e.target.value)}
              />
              to
              <input
                aria-label="End date"
                type="date"
                value={end}
                min={h[0].date}
                max={h.at(-1)!.date}
                onChange={(e) => setEnd(e.target.value)}
              />
            </>
          )}
          {deep && (
            <>
              <Select
                label="Mode"
                options={["All modes", "Tube", "Bus"]}
                value={mode}
                set={setMode}
              />
              <Select
                label="Day of week"
                options={["All days", ...week]}
                value={day}
                set={setDay}
              />
            </>
          )}
        </div>
      )}
      {invalid ? (
        <Note>
          Choose matching travel dates from {date(h[0].date)} to{" "}
          {date(h.at(-1)!.date)}.
        </Note>
      ) : (
        <>
          {!deep ? (
            <div className="kpis">
              {[Users, Activity, BusFront, TrainFront].map((Icon, i) => {
                const k = cols[Math.max(0, i - 1)];
                const old = sum(prev.map((a) => a[k])),
                  val = sums[Math.max(0, i - 1)];
                return (
                  <Kpi
                    key={i}
                    name={
                      [
                        "Total journeys",
                        "Daily average",
                        "Bus journeys",
                        "Tube journeys",
                      ][i]
                    }
                    value={i === 1 ? val / selected.length : val}
                    icon={Icon}
                    color={[0, 3, 1, 2][i]}
                    values={selected.slice(-28).map((a) => a[k])}
                    delta={
                      old && prev.length === selected.length
                        ? (val / old - 1) * 100
                        : undefined
                    }
                    sub={
                      old && prev.length === selected.length
                        ? "vs prior " + prev.length + " days"
                        : "selected period"
                    }
                  />
                );
              })}
            </div>
          ) : (
            <Note>
              Across {selected.length} selected days,{" "}
              {mode === "All modes" ? "Tube and bus" : mode} demand averaged{" "}
              <b>{fmt(Math.round(avg(values)))}</b> journeys. The peak was{" "}
              {fmt(Math.max(...values))} on{" "}
              {date(selected[values.indexOf(Math.max(...values))].date)}.
            </Note>
          )}
          <div className="split large">
            <Card
              title="Journey trends"
              sub={date(selected[0].date) + " – " + date(selected.at(-1)!.date)}
              action={
                <Switch
                  value={period}
                  options={["Daily", "Weekly", "Monthly"]}
                  set={setPeriod}
                />
              }
            >
              <Chart
                label="Passenger journeys by mode"
                x={trend.map((t) => t.date)}
                series={(["bus", "tube"] as const)
                  .filter((k) => metric === "total" || metric === k)
                  .map((k) => ({
                    name: k === "bus" ? "Bus" : "Underground",
                    y: trend.map((t) => t[k]),
                    fill: period === "Daily",
                    bar: period !== "Daily",
                    color: palette[k === "bus" ? 0 : 1],
                  }))}
              />
              {period !== "Daily" && (
                <small>
                  Totals include selected days only. Boundary periods may be
                  partial.
                </small>
              )}
            </Card>
            {!deep ? (
              <Card title="Mode share" sub="Share of observed journeys">
                <div
                  role="img"
                  aria-label={"Bus " + share.toFixed(1) + " percent"}
                  className="ring"
                  style={{
                    background:
                      "conic-gradient(" +
                      palette[0] +
                      " " +
                      share +
                      "%,var(--paper) " +
                      share +
                      "% " +
                      (share + 0.6) +
                      "%," +
                      palette[1] +
                      " 0 99.4%,var(--paper) 0)",
                  }}
                >
                  <div>
                    <strong>{compact(sums[0])}</strong>
                    <small>Journeys</small>
                  </div>
                </div>
                {["Bus", "Underground"].map((v, i) => (
                  <div className="row mix" key={v}>
                    <span>
                      <i style={{ background: palette[i] }} />
                      {v}
                    </span>
                    <b>{(i ? 100 - share : share).toFixed(1)}%</b>
                  </div>
                ))}
              </Card>
            ) : (
              <Card
                title="Weekday profile"
                sub="Average journeys per selected day"
              >
                <Bars
                  items={week.flatMap((w, i) => {
                    const a = selected.filter((d) => weekday(d.date) === i);
                    return a.length
                      ? [
                          [w, Math.round(avg(a.map((d) => d[metric])))] as [
                            string,
                            number,
                          ],
                        ]
                      : [];
                  })}
                />
              </Card>
            )}
          </div>
          <div className={deep ? "" : "split"}>
            <Card
              title={deep ? "Station performance" : "Busiest stations"}
              sub="Recorded rail entry taps across all lines"
              action={
                deep ? (
                  <Export name="stations" rows={ranking} />
                ) : (
                  <a className="more" href="#demand">
                    View all <ArrowRight size={15} />
                  </a>
                )
              }
            >
              {deep ? (
                <>
                  <div className="filters">
                    <input
                      placeholder="Search stations"
                      aria-label="Search stations"
                      value={station}
                      onChange={(e) => setStation(e.target.value)}
                    />
                    <Select
                      label="Borough"
                      value={borough}
                      set={setBorough}
                      options={[
                        "All boroughs",
                        ...[
                          ...new Set(
                            stations
                              .map((s) => s.borough)
                              .filter(Boolean) as string[],
                          ),
                        ].sort(),
                      ]}
                    />
                    <Select
                      label="Serving line"
                      value={line}
                      set={setLine}
                      options={[
                        "All lines",
                        ...[
                          ...new Set(stations.flatMap((s) => s.lines || [])),
                        ].sort(),
                      ]}
                    />
                  </div>
                  <small>
                    Line filters select stations served. Taps have no line
                    attribution. Missing days are excluded.
                  </small>
                  <Table
                    headers={["Station", "Borough", "Entries", "Exits", "Days"]}
                    rows={ranking.map((a) => [
                      a.name,
                      a.borough,
                      fmt(a.entries),
                      fmt(a.exits),
                      a.days,
                    ])}
                  />
                </>
              ) : (
                <Bars
                  items={ranking.slice(0, 5).map((v) => [v.name, v.entries])}
                />
              )}
            </Card>
            {!deep && (
              <Card
                title="Service snapshot"
                sub={
                  "Collected " +
                  date(data.collected) +
                  " · Independent of date filter"
                }
                action={
                  <a className="more" href="#services">
                    Details <ArrowRight size={15} />
                  </a>
                }
              >
                <div className="service">
                  <span className="icon">
                    <TriangleAlert size={19} />
                  </span>
                  <div>
                    <b>
                      {bad.length} of{" "}
                      {new Set(data.lines.map((l) => l.line)).size} lines with
                      notices
                    </b>
                    <small>
                      {bad.join(" · ") || "All lines reported good service"}
                    </small>
                  </div>
                </div>
                <div className="row next">
                  <div>
                    <small>Seven-day passenger forecast</small>
                    <strong>
                      {compact(
                        sum(
                          data.forecasts.Combined.forecast.map(
                            (f) => f.predicted,
                          ),
                        ),
                      )}
                    </strong>
                    <small>
                      From {date(data.forecasts.Combined.forecast[0].date)}
                    </small>
                  </div>
                  <a href="#forecast" className="more">
                    Forecast <ArrowRight size={15} />
                  </a>
                </div>
              </Card>
            )}
          </div>
          {deep && (
            <Card title="Daily journey records">
              <Table
                headers={[
                  "Travel date",
                  "Day",
                  "Calendar",
                  mode === "All modes" ? "Combined" : mode,
                ]}
                rows={selected
                  .slice()
                  .reverse()
                  .map((d) => [
                    date(d.date),
                    week[weekday(d.date)],
                    data.holidays[d.date] || "—",
                    fmt(d[metric]),
                  ])}
              />
            </Card>
          )}
        </>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
