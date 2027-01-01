import { useMemo, useState } from "react";
import {
  Bike,
  ChartNoAxesCombined,
  Clock,
  GitFork,
  MapPin,
  Printer,
  Route,
  Target,
  TriangleAlert,
  Users,
  ArrowUpRight,
} from "lucide-react";
import {
  archive,
  avg,
  date,
  fmt,
  palette,
  repository,
  sum,
  total,
  week,
  weekday,
  type Pulse,
  type Station,
  type Point,
  type Dock,
} from "./data";
import {
  Bars,
  Card,
  Chart,
  Export,
  Kpi,
  Note,
  Select,
  Switch,
  Table,
} from "./ui";
import MapPanel from "./Map";
import { optimise } from "./flow";
type Props = { page: number; data: Pulse; stations: Station[]; title: string };
const descriptions: Record<number, string> = {
  1: "Explore mapped TfL stops, rail stations and cycle docks.",
  3: "Hourly Santander Cycles departures in London local time.",
  4: "Seven-day projections from the end of each historical series.",
  5: "Hire patterns, docking activity and weather in central London.",
  6: "Plan a hypothetical Monday shift from 07:00 to 10:00.",
  7: "Tube, DLR, Overground and Elizabeth line notices.",
  8: "Unusual daily activity against eight earlier matching weekdays.",
  9: "Stress-test the seven-day forecast with your own assumptions.",
  10: "Directed connections between Santander Cycles docking stations.",
  11: "Download analytical tables or print an executive summary.",
  12: "Monitor source coverage, validation and publication dates.",
  13: "Rolling evaluation, prediction errors and feature importance.",
  14: "An independent transport intelligence and demand forecasting project.",
};
const cyclePeriod = "1 Dec 2025 – 31 May 2026";
function slider(
  name: string,
  v: number,
  set: (v: number) => void,
  min: number,
  max: number,
  unit = "",
  step = 1,
) {
  return (
    <label className="slider">
      <span>
        {name}
        <b>
          {v}
          {unit}
        </b>
      </span>
      <input
        type="range"
        aria-label={name}
        value={v}
        min={min}
        max={max}
        step={step}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
function Planner({ docks }: { docks: Dock[] }) {
  const [fill, F] = useState(35),
    [radius, R] = useState(3),
    [budget, B] = useState(100),
    [change, C] = useState(0),
    [capacity, K] = useState(0);
  const p = useMemo(
    () => optimise(docks, fill, radius, budget, change, capacity),
    [docks, fill, radius, budget, change, capacity],
  );
  const byId = new Map(docks.map((d) => [d.id, d]));
  const moves = p.moves.map((m) => ({
    ...m,
    from: byId.get(m.origin)!.name,
    to: byId.get(m.destination)!.name,
  }));
  const links = moves.map((m) => ({
    a: byId.get(m.origin)!,
    b: byId.get(m.destination)!,
    label: m.from + " → " + m.to + " · " + m.bikes + " bikes",
  }));
  const points = [...new Set(links.flatMap((l) => [l.a, l.b]))].map((x) => ({
    ...x,
    detail: "AM departures " + x.outbound + " · returns " + x.inbound,
  }));
  return (
    <>
      <div className="kpis">
        {[
          "Initial shortfall",
          "Bikes moved",
          "Remaining shortfall",
          "Bike-kilometres",
        ].map((n, i) => (
          <Kpi
            key={n}
            name={n}
            icon={[TriangleAlert, Bike, Target, Route][i]}
            color={i}
            value={[p.before, p.before - p.after, p.after, p.bikeKm][i]}
            sub={i === 3 ? "Straight-line estimate" : "Hypothetical bikes"}
          />
        ))}
      </div>
      <div className="split reverse">
        <Card
          title="Planning assumptions"
          sub="1 June 2026 · Historical scenario"
        >
          {slider("Opening fill", fill, F, 0, 100, "%")}
          {slider("Max distance", radius, R, 0.5, 8, " km", 0.5)}
          {slider("Transfer limit", budget, B, 0, 300)}
          {slider("Flow change", change, C, -50, 100, "%")}
          {slider("Dock capacity override", capacity, K, 0, 100)}
          <small>
            0 uses each matched BikePoint capacity. Starting inventory is
            assumed.
          </small>
        </Card>
        <Card
          title="Transfer plan"
          sub="Direct connections only. Hover for direction and quantity."
        >
          <MapPanel points={points} links={links} cluster={false} />
        </Card>
      </div>
      <Note>
        The plan assigns {p.before - p.after} bikes across {moves.length}{" "}
        transfers. It maximises covered shortages, then minimises
        bike-kilometres. Expected net departures use the last four non-holiday
        Mondays. Donors retain two spare bikes. Results omit within-hour timing
        and vehicle routing.
      </Note>
      <Card
        title="Recommended transfers"
        sub="Highest original shortage first"
        action={<Export name="transfers" rows={moves} />}
      >
        <Table
          headers={["From", "To", "Bikes", "Distance", "Initial need"]}
          rows={moves.map((m) => [
            m.from,
            m.to,
            m.bikes,
            m.metres + " m",
            m.shortage,
          ])}
        />
      </Card>
      <Card
        title="Dock requirements"
        sub="Only locations with matched capacity and coordinates"
      >
        <Table
          headers={[
            "Dock",
            "AM departures",
            "AM returns",
            "Capacity",
            "Initial shortage",
            "Spare after reserve",
          ]}
          rows={docks
            .map((d, i) => ({ ...d, gap: p.balance[i] }))
            .filter((d) => d.capacity)
            .sort((a, b) => b.gap - a.gap)
            .map((d) => [
              d.name,
              d.outbound,
              d.inbound,
              capacity || d.capacity,
              Math.max(d.gap, 0),
              Math.max(-d.gap - 2, 0),
            ])}
        />
      </Card>
    </>
  );
}
export default function Explore({ page, data: d, stations, title }: Props) {
  const [series, S] = useState("Combined"),
    [filter, F] = useState(""),
    [kind, K] = useState(""),
    [category, C] = useState(""),
    [search, Q] = useState(""),
    [change, A] = useState(20),
    [loss, L] = useState(10),
    [unit, U] = useState(1000);
  const c = d.cycles,
    model = d.forecasts[series],
    pred = model.forecast,
    back = model.backtest,
    base = sum(pred.map((a) => a.predicted));
  const totalRides = sum(c.days.map((a) => a.count)),
    last = d.history.at(-1)!.date;
  const byId = new Map(c.docks.map((d) => [d.id, d]));
  const titleRow = (
    <div className="row title">
      <div>
        <h1>{title}</h1>
        <p>{descriptions[page]}</p>
      </div>
      {[4, 9, 13].includes(page) && (
        <Select
          label="Forecast series"
          options={Object.keys(d.forecasts)}
          value={series}
          set={S}
        />
      )}
    </div>
  );
  const input = (placeholder: string) => (
    <input
      type="search"
      value={search}
      onChange={(e) => Q(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
    />
  );
  const find = (x: string) =>
    x.toLowerCase().includes(search.toLowerCase().trim());
  const anomalyRows = d.alerts.filter(
    (a) =>
      find(a.name) &&
      (!filter || filter === "All severities" || a.severity === filter),
  );
  const links = c.routes
    .filter(
      (a) =>
        a.origin !== a.destination &&
        byId.get(a.origin)?.lat &&
        byId.get(a.destination)?.lat,
    )
    .slice(0, 18)
    .map((a) => ({
      a: byId.get(a.origin)!,
      b: byId.get(a.destination)!,
      label:
        byId.get(a.origin)!.name +
        " → " +
        byId.get(a.destination)!.name +
        " · " +
        fmt(a.rides) +
        " rides",
    }));
  function body() {
    if (page === 1) {
      const layer = kind || "Locations";
      const points: Point[] = [];
      const index = new Map(stations.map((s) => [s.id, s]));
      const notices = new Set(
        d.lines.filter((l) => l.code !== 10).map((l) => l.line),
      );
      for (const s of d.stops) {
        const a = index.get(s.id);
        if (
          layer === "AM bike departures" ||
          (layer === "Entry intensity" && !a) ||
          (layer === "Line notices" && !s.lines?.some((l) => notices.has(l)))
        )
          continue;
        const entries = a ? total(a.entries.slice(-28)) : undefined;
        const recent = a?.entries
          .slice(-28)
          .filter((n, i) => i % 7 === 0 && n >= 0);
        points.push({
          ...s,
          value: entries,
          detail: a
            ? "Entry taps · final 28 days to " +
              date(last) +
              " · Next-day weekday estimate " +
              (recent?.length ? fmt(Math.round(avg(recent))) : "unavailable")
            : "Infrastructure only",
        });
      }
      if (layer === "Locations" || layer === "AM bike departures")
        for (const b of c.docks)
          if (b.lat)
            points.push({
              ...b,
              value: layer === "Locations" ? b.starts : b.outbound,
              detail:
                "Starts " +
                fmt(b.starts) +
                " · Returns " +
                fmt(b.returns) +
                " · AM departure estimate " +
                b.outbound,
            });
      const subset = points.filter(
        (p) =>
          find(p.name) &&
          (!filter || filter === "All modes" || p.mode === filter) &&
          (!category || category === "All boroughs" || p.borough === category),
      );
      return (
        <Card
          title={fmt(subset.length) + " locations"}
          sub="Rail sizes show 28-day entries. Cycle sizes show six-month starts or Monday morning estimates."
        >
          <div className="filters">
            {input("Search locations")}
            <Select
              label="Map layer"
              value={layer}
              options={[
                "Locations",
                "Entry intensity",
                "AM bike departures",
                "Line notices",
              ]}
              set={(v) => {
                K(v);
                F("");
                C("");
              }}
            />
            <Select
              label="Map mode"
              value={filter || "All modes"}
              options={["All modes", ...new Set(points.map((p) => p.mode))]}
              set={F}
            />
            <Select
              label="Map borough"
              value={category || "All boroughs"}
              options={[
                "All boroughs",
                ...[...new Set(points.map((p) => p.borough!))].sort(),
              ]}
              set={C}
            />
          </div>
          <div className="bigmap">
            <MapPanel
              points={subset}
              heat={layer === "Entry intensity"}
              cluster={layer === "Locations" || layer === "Line notices"}
            />
          </div>
          <p>
            Bus coverage is a sample from page one of TfL StopPoint. Notices
            flag stations served by affected lines. Rail estimates average the
            previous four matching weekdays with data. Cycle estimates cover
            07:00–10:00 on 1 June 2026.
          </p>
        </Card>
      );
    }
    if (page === 3) {
      const dock = c.docks.find((b) => b.name === filter);
      const days = c.days.filter(
        (t) =>
          !kind ||
          kind === "All dates" ||
          (kind === "Bank holidays"
            ? d.holidays[t.date]
            : t.date.startsWith(kind)),
      );
      const grid = dock
        ? dock.hours
        : week.map((_, i) =>
            Array.from({ length: 24 }, (_, j) =>
              sum(
                days
                  .filter((t) => weekday(t.date) === i)
                  .map((t) => t.hours[j]),
              ),
            ),
          );
      const max = Math.max(...grid.flat());
      const hours = Array.from({ length: 24 }, (_, i) => i);
      const ranked = hours
        .map((i) => ({ hour: i, count: sum(grid.map((r) => r[i])) }))
        .sort((a, b) => b.count - a.count);
      const peak = ranked[0];
      const times = (i: number) => String(i).padStart(2, "0") + ":00";
      return (
        <>
          <Card
            title="Day and hour heatmap"
            sub={cyclePeriod + " · Hire starts"}
          >
            <div className="filters">
              <Select
                label="Cycle station"
                value={filter || "All docks"}
                options={[
                  "All docks",
                  ...new Set(c.docks.map((d) => d.name).sort()),
                ]}
                set={(v) => {
                  F(v);
                  K("");
                  Q("");
                }}
              />
              {!dock && (
                <Select
                  label="Month"
                  value={kind || "All dates"}
                  options={[
                    "All dates",
                    "Bank holidays",
                    ...new Set(c.days.map((d) => d.date.slice(0, 7))),
                  ]}
                  set={(v) => {
                    K(v);
                    Q("");
                  }}
                />
              )}
            </div>
            <div className="scroll">
              <div className="heat">
                <span />
                {hours.map((i) => (
                  <span key={i}>{i}</span>
                ))}
                {grid.map((r, i) => (
                  <div key={i}>
                    <span>{week[i]}</span>
                    {r.map((v, j) => (
                      <button
                        key={j}
                        style={{
                          background:
                            "rgba(70,91,243," +
                            (0.06 + (0.94 * v) / (max || 1)) +
                            ")",
                        }}
                        title={week[i] + " " + times(j) + " · " + fmt(v)}
                        aria-label={
                          week[i] + " " + times(j) + " " + fmt(v) + " hires"
                        }
                        onClick={() =>
                          Q(
                            week[i] +
                              " at " +
                              times(j) +
                              " · " +
                              fmt(v) +
                              " starts",
                          )
                        }
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <small>{search || "Select a cell to inspect total starts."}</small>
          </Card>
          <Note>
            Review bike supply just before <b>{times(peak.hour)}</b>. This hour
            accounts for {fmt(peak.count)} starts across the selection. Counts
            measure demand and do not establish crowding.
          </Note>
          <Card
            title="Average starts per day by hour"
            sub="Monday–Friday compared with Saturday–Sunday"
          >
            <Chart
              x={hours.map(times)}
              label="Starts by hour"
              series={["Weekday", "Weekend"].map((name, k) => ({
                name,
                bar: true,
                y: hours.map((h) =>
                  Math.round(
                    sum(
                      grid.filter((_, i) => +(i >= 5) === k).map((r) => r[h]),
                    ) /
                      Math.max(
                        1,
                        days.filter((t) => +(weekday(t.date) >= 5) === k)
                          .length,
                      ),
                  ),
                ),
              }))}
            />
          </Card>
        </>
      );
    }
    if (page === 4 || page === 13) {
      const test = model.test[model.winner];
      return (
        <>
          <div className="kpis">
            <Kpi
              name="Selected model"
              value={model.winner}
              icon={ChartNoAxesCombined}
              sub="Lowest validation MAE"
            />
            <Kpi
              name="Test WAPE"
              value={test.wape + "%"}
              icon={Target}
              sub="28 held-out days"
              color={1}
            />
            <Kpi
              name="Mean absolute error"
              value={test.mae}
              icon={TriangleAlert}
              sub="Per test day"
              color={2}
            />
            <Kpi
              name="Next seven days"
              value={base}
              icon={series === "Cycles" ? Bike : Users}
              sub={"From " + date(pred[0].date)}
              color={3}
            />
          </div>
          {page === 4 ? (
            <>
              <Card
                title={series + " forecast"}
                sub="Daily predictions and empirical bounds"
                action={<Export name={series + "-forecast"} rows={pred} />}
              >
                <Chart
                  x={pred.map((r) => r.date)}
                  series={[
                    { name: "Prediction", y: pred.map((r) => r.predicted) },
                    { name: "Lower", y: pred.map((r) => r.low), dash: true },
                    { name: "Upper", y: pred.map((r) => r.high), dash: true },
                  ]}
                  label="Daily forecast interval"
                />
              </Card>
              <Note>
                These dates follow the historical data cutoff. Bounds use the
                90th percentile of absolute validation errors and covered{" "}
                {model.coverage}% of test days.{" "}
                <a href="#models">Compare models</a>
              </Note>
              <Card title="Forecast detail">
                <Table
                  headers={["Date", "Day", "Lower", "Prediction", "Upper"]}
                  rows={pred.map((r) => [
                    date(r.date),
                    week[weekday(r.date)],
                    fmt(r.low),
                    fmt(r.predicted),
                    fmt(r.high),
                  ])}
                />
              </Card>
            </>
          ) : (
            <>
              <Card
                title="Model comparison"
                sub={
                  "Validation begins " +
                  date(model.validationStart) +
                  " · Test begins " +
                  date(back[0].date)
                }
                action={
                  <Switch
                    value={filter || "Test"}
                    options={["Test", "Validation"]}
                    set={F}
                  />
                }
              >
                <Table
                  headers={["Method", "MAE", "RMSE", "WAPE", "R²"]}
                  rows={Object.entries(
                    filter === "Validation" ? model.validation : model.test,
                  )
                    .sort((a, b) => a[1].mae - b[1].mae)
                    .map(([name, m]) => [
                      name + (model.winner === name ? " · selected" : ""),
                      fmt(m.mae),
                      fmt(m.rmse),
                      m.wape + "%",
                      m.r2,
                    ])}
                />
              </Card>
              <div className="split">
                <Card
                  title="Random forest feature importance"
                  sub="Share of impurity reduction (%) for the fitted forest"
                >
                  <Bars items={model.importance.slice(0, 7)} />
                </Card>
                <Card title="Evaluation design">
                  <p>
                    Eight weekly validation folds select the model with the
                    lowest mean absolute error. Four later weeks test that
                    choice. The training window expands each week.
                  </p>
                  <p>
                    Predictors use calendar information and demand at least
                    seven days old. The chart describes the forest even when
                    Ridge wins. Importance measures association.
                  </p>
                  <p>
                    WAPE divides total absolute error by observed volume.
                    Negative R² means the test mean fits better.
                  </p>
                </Card>
              </div>
            </>
          )}
          <Card
            title="Actual vs predicted"
            sub="Rolling seven-day forecasts on the final 28 days"
            action={<Export name="errors" rows={back} />}
          >
            <Chart
              label="Test actual versus predicted"
              x={back.map((r) => r.date)}
              series={[
                { name: "Actual", y: back.map((r) => r.actual) },
                {
                  name: model.winner,
                  y: back.map((r) => r.predicted),
                  dash: true,
                },
              ]}
            />
          </Card>
        </>
      );
    }
    if (page === 5) {
      const wet = c.days.filter((d) => d.rain >= 1),
        dry = c.days.filter((d) => d.rain < 1);
      const rows = c.docks.filter((b) => find(b.name));
      return (
        <>
          <div className="kpis">
            <Kpi
              name="Total hires"
              value={totalRides}
              icon={Bike}
              sub={cyclePeriod}
            />
            <Kpi
              name="Mean duration"
              value={c.minutes + " min"}
              icon={Clock}
              color={1}
              sub={"Median " + c.median + " min"}
            />
            <Kpi
              name="Dock identifiers"
              value={c.docks.length}
              icon={MapPin}
              color={2}
              sub="Origins and returns"
            />
            <Kpi
              name="Distinct pairs"
              value={c.pairs}
              icon={GitFork}
              color={3}
              sub="Includes round trips"
            />
          </div>
          <Card
            title="Daily hire activity"
            sub={cyclePeriod}
            action={
              <Switch
                options={["Hires", "Rainfall", "Temperature"]}
                value={kind || "Hires"}
                set={K}
              />
            }
          >
            <Chart
              x={c.days.map((a) => a.date)}
              series={
                kind === "Rainfall"
                  ? [
                      {
                        name: "Rain (mm)",
                        y: c.days.map((a) => a.rain),
                        bar: true,
                      },
                    ]
                  : kind === "Temperature"
                    ? [
                        {
                          name: "Mean temperature (°C)",
                          y: c.days.map((a) => a.temperature),
                        },
                      ]
                    : [
                        { name: "Starts", y: c.days.map((a) => a.count) },
                        {
                          name: "Trailing 7-day average",
                          y: c.days.map((_, i) =>
                            Math.round(
                              avg(
                                c.days
                                  .slice(Math.max(0, i - 6), i + 1)
                                  .map((a) => a.count),
                              ),
                            ),
                          ),
                        },
                      ]
              }
              label="Cycle usage or weather"
            />
          </Card>
          <Note>
            Days with at least 1 mm of precipitation averaged{" "}
            {fmt(Math.round(avg(wet.map((a) => a.count))))} hires across{" "}
            {wet.length} days. Drier days averaged{" "}
            {fmt(Math.round(avg(dry.map((a) => a.count))))}. Season and weekday
            mix can affect this comparison.
          </Note>
          <Card title="Journey duration" sub="Minutes from TfL duration field">
            <Chart
              label="Duration distribution"
              x={[
                "0–5",
                "5–10",
                "10–15",
                "15–20",
                "20–30",
                "30–45",
                "45–60",
                "60–120",
                "120+",
              ]}
              series={[
                { name: "Hires", bar: true, y: c.durations, color: palette[1] },
              ]}
              height={190}
            />
          </Card>
          <Card title="Dock activity" action={input("Search docks")}>
            <Table
              headers={[
                "Dock",
                "Starts",
                "Returns",
                "Net returns",
                "Matched capacity",
              ]}
              rows={rows.map((b) => [
                b.name,
                fmt(b.starts),
                fmt(b.returns),
                fmt(b.returns - b.starts),
                b.capacity ?? "—",
              ])}
            />
          </Card>
        </>
      );
    }
    if (page === 6) return <Planner docks={c.docks} />;
    if (page === 7) {
      const lines = d.lines.filter(
        (l) =>
          find(l.line) && (!filter || filter === "All lines" || l.code !== 10),
      );
      return (
        <>
          <Note>
            Snapshot collected {date(d.collected)} at{" "}
            {d.collected.slice(11, 16)} UTC. A line can have several notices,
            including future works. This snapshot cannot establish frequency,
            duration or demand impact.{" "}
            <a href="https://tfl.gov.uk/tube-dlr-overground/status/">
              Check TfL before travelling
            </a>
            .
          </Note>
          <Card
            title="Recorded line status"
            sub={
              new Set(d.lines.filter((l) => l.code !== 10).map((l) => l.line))
                .size + " lines with notices"
            }
            action={<Export name="line-status" rows={lines} />}
          >
            <div className="filters">
              {input("Search lines")}
              <Switch
                options={["All lines", "Notices"]}
                value={filter || "All lines"}
                set={F}
              />
            </div>
            <Table
              headers={["Line", "Mode", "Status", "TfL notice"]}
              rows={lines
                .sort((a, b) => a.code - b.code)
                .map((l) => [
                  l.line,
                  l.mode,
                  <b className={l.code === 10 ? "up" : "down"}>{l.status}</b>,
                  l.reason || "—",
                ])}
            />
          </Card>
        </>
      );
    }
    if (page === 8)
      return (
        <>
          <Note>
            Review days at least three standard deviations from the prior eight
            same weekdays. High severity starts at five. The station screen uses
            entry taps at busy stations and keeps up to four flags per station.
            A flag does not establish cause.
          </Note>
          <Card
            title="Demand exceptions"
            sub={fmt(anomalyRows.length) + " flags · observation date shown"}
            action={<Export name="flags" rows={anomalyRows} />}
          >
            <div className="filters">
              {input("Search station or mode")}
              <Select
                label="Severity"
                options={["All severities", "High", "Review"]}
                set={F}
                value={filter || "All severities"}
              />
            </div>
            <Table
              headers={[
                "Date",
                "Series",
                "Expected",
                "Observed",
                "Deviation",
                "Z-score",
                "Severity",
              ]}
              rows={anomalyRows.map((a) => [
                date(a.date),
                a.name,
                fmt(a.expected),
                fmt(a.actual),
                fmt(a.actual - a.expected),
                a.z,
                <b className={a.severity === "High" ? "down" : "up"}>
                  {a.severity}
                </b>,
              ])}
            />
          </Card>
        </>
      );
    if (page === 9) {
      const sim = Math.round(base * (1 + change / 100)),
        capacity = Math.round(base * (1 - loss / 100)),
        extra = Math.max(0, Math.ceil((sim - capacity) / unit));
      return (
        <>
          <div className="split reverse">
            <Card title="Scenario assumptions" sub="Hypothetical, seven days">
              {slider("Demand change", change, A, -50, 100, "%")}
              {slider("Capacity reduction", loss, L, 0, 80, "%")}
              {slider("Trips per extra unit", unit, U, 100, 5000, "", 100)}
              <button
                onClick={() => {
                  A(0);
                  L(0);
                  U(1000);
                }}
              >
                Reset scenario
              </button>
            </Card>
            <Card
              title="Baseline and simulated demand"
              sub={"Week from " + date(pred[0].date)}
            >
              <Chart
                x={pred.map((a) => a.date)}
                label="Scenario comparison"
                series={[
                  {
                    name: "Baseline",
                    y: pred.map((a) => a.predicted),
                    bar: true,
                  },
                  {
                    name: "Scenario",
                    y: pred.map((a) =>
                      Math.round(a.predicted * (1 + change / 100)),
                    ),
                    bar: true,
                  },
                ]}
              />
            </Card>
          </div>
          <Note>
            Assuming capacity initially equals forecast demand of {fmt(base)}{" "}
            trips, this scenario gives <b>{fmt(sim)} trips</b> (
            {change > 0 ? "+" : ""}
            {change}%, a change of {fmt(sim - base)}). Remaining capacity of{" "}
            {fmt(capacity)} would require {fmt(extra)} extra units at{" "}
            {fmt(unit)} trips each.
          </Note>
          <Card
            title="Where to review resources"
            sub="Uniform change applied to historical counts. Locations ranked by baseline volume."
          >
            <Table
              headers={[
                "Location",
                "Historical basis",
                "Baseline",
                "Scenario",
                "Change",
              ]}
              rows={(series === "Cycles"
                ? c.docks.map((b) => ({ name: b.name, n: b.starts }))
                : stations.map((s) => ({
                    name: s.name,
                    n: total(s.entries.slice(-28)),
                  }))
              )
                .sort((a, b) => b.n - a.n)
                .slice(0, 10)
                .map((a) => [
                  a.name,
                  series === "Cycles"
                    ? "Six-month hires"
                    : "28-day rail entries (all lines)",
                  fmt(a.n),
                  fmt(Math.round(a.n * (1 + change / 100))),
                  fmt(Math.round((a.n * change) / 100)),
                ])}
            />
          </Card>
        </>
      );
    }
    if (page === 10) {
      const routes = c.routes
        .map((r) => ({
          from: byId.get(r.origin)!.name,
          to: byId.get(r.destination)!.name,
          rides: r.rides,
        }))
        .filter((r) => find(r.from + " " + r.to));
      const hubs = c.docks.slice().sort((a, b) => b.rank - a.rank);
      const top = hubs.slice(0, 6);
      const cells = new Map(
        c.routes.map((r) => [r.origin + "-" + r.destination, r.rides]),
      );
      return (
        <>
          <Note>
            The ten busiest origins accounted for{" "}
            {(
              (100 * sum(c.docks.slice(0, 10).map((x) => x.starts))) /
              totalRides
            ).toFixed(2)}
            % of hires. Weighted PageRank identifies connected destinations
            using the full directed trip graph, excluding self-loops.
          </Note>
          <Card
            title="Popular connections"
            sub="18 busiest mapped non-loop pairs · straight connections between hire endpoints, not travelled routes"
          >
            <MapPanel
              links={links}
              points={[...new Set(links.flatMap((l) => [l.a, l.b]))]}
              cluster={false}
            />
          </Card>
          <Card
            title="Origin and destination matrix"
            sub="Six leading PageRank docks. A dash indicates a pair outside the retained top 2,000."
          >
            <Table
              headers={["From / to", ...top.map((d) => String(d.id))]}
              rows={top.map((a) => [
                a.id + " · " + a.name,
                ...top.map((b) => cells.get(a.id + "-" + b.id) ?? "—"),
              ])}
            />
          </Card>
          <Card
            title="Top 2,000 directed pairs"
            sub={cyclePeriod}
            action={input("Search endpoints")}
          >
            <Table
              headers={["From", "To", "Hires"]}
              rows={routes.map((r) => [r.from, r.to, fmt(r.rides)])}
            />
          </Card>
          <Card title="Station connectivity">
            <Table
              headers={["Dock", "PageRank (%)", "Distinct destinations"]}
              rows={hubs.map((h) => [h.name, h.rank, h.links])}
            />
          </Card>
        </>
      );
    }
    if (page === 11) {
      const recent = d.history.slice(-28),
        old = d.history.slice(-56, -28);
      const val = sum(recent.map((a) => a.total)),
        prior = sum(old.map((a) => a.total));
      const reports: [string, object[], string?][] = [
        ["Daily demand", d.history, "v_daily"],
        [
          "Station totals",
          stations.map((s) => ({
            station: s.name,
            borough: s.borough,
            entries: total(s.entries),
            exits: total(s.exits),
          })),
        ],
        [
          "Forecasts",
          Object.entries(d.forecasts).flatMap(([series, f]) =>
            f.forecast.map((r) => ({ series, ...r, model: f.winner })),
          ),
          "fact_forecast",
        ],
        ["Anomalies", d.alerts],
        [
          "Cycle activity",
          c.days.map((a) => ({
            date: a.date,
            hires: a.count,
            rain_mm: a.rain,
            temp_c: a.temperature,
          })),
          "fact_cycle_day",
        ],
        [
          "Dock activity",
          c.docks.map((a) => ({
            id: a.id,
            name: a.name,
            starts: a.starts,
            returns: a.returns,
            capacity: a.capacity,
            lat: a.lat,
            lon: a.lon,
          })),
          "dim_dock",
        ],
        ["Top cycle pairs", c.routes, "fact_top_od"],
        ["Line status", d.lines],
        ["Data quality", d.quality],
      ];
      return (
        <>
          <Card
            title="Executive summary"
            sub={"28 days to " + date(last)}
            action={
              <button onClick={() => window.print()}>
                <Printer size={16} />
                Print / PDF
              </button>
            }
          >
            <p>
              Passengers made {fmt(val)} recorded Tube and bus journeys,{" "}
              {(100 * Math.abs(val / prior - 1)).toFixed(1)}%{" "}
              {val > prior ? "above" : "below"} the prior 28 days. Compare
              holidays before changing regular schedules.
            </p>
            <p>
              The next seven days have a combined forecast of {fmt(base)}{" "}
              journeys. The model’s held-out WAPE was{" "}
              {model.test[model.winner].wape}%. Across the separate cycling
              window, {c.docks[0].name} led with {fmt(c.docks[0].starts)}{" "}
              starts.
            </p>
          </Card>
          <Card
            title="Downloads"
            sub="Excel-compatible CSV files. Parquet reports use database table columns."
          >
            {reports.map(([n, r, k]) => (
              <div className="row report" key={n}>
                <b>
                  {n}
                  <small>{fmt(r.length)} rows</small>
                </b>
                <div className="flex">
                  {k && (
                    <a
                      href={
                        archive
                          ? "./data/" + k + ".parquet"
                          : "./api/reports/" + k + "?fmt=parquet"
                      }
                      download
                    >
                      Parquet
                    </a>
                  )}
                  <Export name={n} rows={r} label="CSV" />
                </div>
              </div>
            ))}
            <p>
              <a href="#redistribution">
                Configure and export a bike transfer plan →
              </a>
            </p>
          </Card>
        </>
      );
    }
    if (page === 12)
      return (
        <>
          <Card
            title="Pipeline snapshot"
            sub={
              "Built " + date(d.built) + " · " + d.built.slice(11, 16) + " UTC"
            }
          >
            <Table
              headers={[
                "Input",
                "Read",
                "Accepted",
                "Missing rows %",
                "Duplicates",
                "Rejected",
              ]}
              rows={d.quality.map((a) => [
                a.source,
                fmt(a.rows),
                fmt(a.accepted),
                a.missing,
                fmt(a.duplicates),
                a.rejected,
              ])}
            />
          </Card>
          <Card title="Coverage & matching">
            <Table
              headers={["Source", "Coverage", "Grain"]}
              rows={[
                [
                  "Tube & bus",
                  date(d.history[0].date) + " – " + date(last),
                  "Daily journeys",
                ],
                [
                  "Rail footfall",
                  stations.filter((s) => s.id).length +
                    " of " +
                    stations.length +
                    " matched to stops",
                  "Station-day taps",
                ],
                ["Cycle trips", cyclePeriod, "Hire records"],
                [
                  "Cycle locations",
                  c.docks.filter((a) => a.lat).length +
                    " of " +
                    c.docks.length +
                    " matched",
                  "Terminal identifiers",
                ],
                ["Line notices", date(d.collected), "API snapshot"],
                ["Weather", cyclePeriod, "Daily central London grid cell"],
              ]}
            />
          </Card>
          <Note>
            Missing rows have at least one null analytical field before
            cleaning. The cycling window excludes records outside complete
            dates. {fmt(d.quality[2].over24h!)} hires over 24 hours were
            retained and flagged. Missing station-days stay absent. Tube and bus
            series have {d.history.length} daily observations each.
          </Note>
        </>
      );
    return (
      <>
        <Card
          title="LondonPulse"
          sub="Transport intelligence & demand forecasting"
        >
          <p>
            Built by <b>Pratham Gajjar</b> to explore when London travels, how
            demand changes and where to reposition shared bikes. The data
            describes specific modes and observation windows. LondonPulse is
            independent of Transport for London.
          </p>
          <p>
            {archive
              ? "This GitHub Pages edition reads compressed API exports. Historical predictions, local planning calculations and downloadable tables work without a server."
              : "This edition uses FastAPI and PostgreSQL."}
          </p>
          <p>
            <a href={repository}>
              Source and methodology <ArrowUpRight size={15} />
            </a>
          </p>
        </Card>
        <Card title="Data and credits">
          <p>
            Powered by{" "}
            <a href="https://tfl.gov.uk/info-for/open-data-users/">
              TfL Open Data
            </a>
            . Contains OS data © Crown copyright and database rights 2016.
            Geomni UK Map data © and database rights [2019].
          </p>
          <p>
            Bank holidays from GOV.UK under the Open Government Licence.
            Boroughs derived from ONS 2013 districts via UK-GeoJSON. Contains
            National Statistics data © Crown copyright and database right 2013.
            Contains OS data © Crown copyright and database right 2013.
          </p>
          <p>
            Weather data by <a href="https://open-meteo.com/">Open-Meteo</a>{" "}
            under CC BY 4.0. Map tiles and data © OpenStreetMap contributors.
          </p>
        </Card>
      </>
    );
  }
  return (
    <>
      {titleRow}
      {body()}
    </>
  );
}
