export type Point = {
  id: string | number;
  name: string;
  mode: string;
  lines?: string[];
  station?: string;
  lat?: number;
  lon?: number;
  borough?: string;
  value?: number;
  detail?: string;
};
export type Dock = Point & {
  id: number;
  capacity?: number;
  starts: number;
  returns: number;
  inbound: number;
  outbound: number;
  rank: number;
  links: number;
  hours: number[][];
};
export type Station = Pick<Point, "name" | "borough" | "lines" | "id"> & {
  entries: number[];
  exits: number[];
};
export type Day = { date: string; total: number; tube: number; bus: number };
type Stats = { mae: number; rmse: number; wape: number; r2: number };
type Model = {
  winner: string;
  validation: Record<string, Stats>;
  test: Record<string, Stats>;
  validationStart: string;
  coverage: number;
  importance: [string, number][];
  forecast: { date: string; predicted: number; low: number; high: number }[];
  backtest: {
    date: string;
    predicted: number;
    actual: number;
    error: number;
  }[];
};
export type Pulse = {
  built: string;
  collected: string;
  history: Day[];
  stops: Point[];
  holidays: Record<string, string>;
  forecasts: Record<string, Model>;
  lines: {
    mode: string;
    line: string;
    code: number;
    status: string;
    reason: string;
  }[];
  alerts: {
    date: string;
    name: string;
    actual: number;
    expected: number;
    severity: string;
    z: number;
  }[];
  quality: {
    source: string;
    rows: number;
    accepted: number;
    rejected: number;
    duplicates: number;
    missing: number;
    over24h?: number;
  }[];
  cycles: {
    days: {
      date: string;
      count: number;
      rain: number;
      temperature: number;
      hours: number[];
    }[];
    docks: Dock[];
    routes: { origin: number; destination: number; rides: number }[];
    hours: number[][];
    minutes: number;
    median: number;
    durations: number[];
    pairs: number;
    mondays: string[];
  };
};
export const archive = import.meta.env.VITE_STATIC === "true";
export async function load(name: string) {
  const response = await fetch(
    archive ? "./data/" + name + ".json.gz" : "./api/bundle/" + name,
  );
  if (!response.ok || !response.body) throw Error("No response");
  const blob = await response.blob();
  const compressed =
    new Uint8Array(await blob.slice(0, 2).arrayBuffer())[0] === 31;
  return new Response(
    compressed
      ? blob.stream().pipeThrough(new DecompressionStream("gzip"))
      : blob,
  ).json();
}
export const repository =
  "https://github.com/gajjarpratham001-web/gajjarpratham001-web.github.io/tree/londonpulse";
export const sum = (x: number[]) => x.reduce((a, b) => a + b, 0);
export const avg = (x: number[]) => sum(x) / x.length;
export const fmt = (x: number) =>
  x.toLocaleString("en-GB", { maximumFractionDigits: 2 });
export const compact = (x: number) =>
  Math.abs(x) >= 1e6
    ? (x / 1e6).toFixed(2) + "M"
    : Math.abs(x) >= 1e4
      ? (x / 1e3).toFixed(1) + "k"
      : fmt(x);
export const date = (v: string, year = true) =>
  new Date(v.slice(0, 10) + "T00:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: year ? "numeric" : undefined,
  });
export const weekday = (v: string) => (new Date(v).getUTCDay() + 6) % 7;
export const week = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const total = (x: number[]) => sum(x.filter((n) => n >= 0));
export const palette = ["#495bf3", "#0eb69b", "#f69a43", "#9460ea", "#f06384"];
export function csv(name: string, rows: object[]) {
  if (!rows.length) return;
  const cell = (v: unknown) =>
    '"' +
    String(
      typeof v === "string" && /^[=+@\-\t\r]/.test(v) ? "'" + v : (v ?? ""),
    ).replaceAll('"', '""') +
    '"';
  const keys = Object.keys(rows[0]);
  const text = [
    keys,
    ...rows.map((row) => keys.map((k) => Reflect.get(row, k))),
  ]
    .map((r) => r.map(cell).join(","))
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff", text], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "LondonPulse-" + name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
