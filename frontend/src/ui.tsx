import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Lightbulb,
  type LucideIcon,
} from "lucide-react";
import { compact, fmt, palette, csv } from "./data";
import type { Data } from "plotly.js";
export function Card({
  title,
  sub,
  action,
  children,
  className = "",
}: {
  title: string;
  sub?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"card " + className}>
      <div className="row head">
        <div>
          <h2>{title}</h2>
          {sub && <small>{sub}</small>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Note({ children }: { children: ReactNode }) {
  return (
    <div className="note">
      <Lightbulb size={18} />
      <div>{children}</div>
    </div>
  );
}
export function Export({
  name,
  rows,
  label = "Export CSV",
}: {
  name: string;
  rows: object[];
  label?: string;
}) {
  return (
    <button
      disabled={!rows.length}
      className="primary"
      onClick={() => csv(name, rows)}
    >
      <Download size={16} />
      {label}
    </button>
  );
}
export function Select({
  label,
  value,
  set,
  options,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  options: string[];
}) {
  return (
    <select
      aria-label={label}
      title={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {options.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
export function Switch({
  value,
  set,
  options,
}: {
  value: string;
  set: (v: string) => void;
  options: string[];
}) {
  return (
    <div className="switch">
      {options.map((x) => (
        <button key={x} aria-pressed={x === value} onClick={() => set(x)}>
          {x}
        </button>
      ))}
    </div>
  );
}
export function Kpi({
  name,
  value,
  icon: Icon,
  color = 0,
  sub,
  values,
  delta,
}: {
  name: string;
  value: string | number;
  icon: LucideIcon;
  color?: number;
  sub?: string;
  values?: number[];
  delta?: number;
}) {
  const line = values
    ?.map((v, i) =>
      [
        (i * 98) / Math.max(1, values.length - 1) + 1,
        32 -
          ((v - Math.min(...values)) * 29) /
            Math.max(1, Math.max(...values) - Math.min(...values)),
      ].join(","),
    )
    .join(" ");
  const up = (delta ?? 0) >= 0;
  return (
    <section
      className="card kpi"
      style={{ "--tone": palette[color] } as React.CSSProperties}
    >
      <div className="flex">
        <span className="icon">
          <Icon size={18} />
        </span>
        {name}
      </div>
      <div className="row">
        <strong title={String(value)}>
          {typeof value === "number" ? compact(value) : value}
        </strong>
        {values && (
          <svg className="spark" viewBox="0 0 100 36">
            <defs>
              <linearGradient id={"area" + color} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="var(--tone)" stopOpacity=".27" />
                <stop stopColor="var(--tone)" offset="1" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon
              points={"1,36 " + line + " 99,36"}
              fill={"url(#area" + color + ")"}
            />
            <polyline
              points={line}
              fill="none"
              stroke="var(--tone)"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <small>
        {delta !== undefined && (
          <b className={up ? "up" : "down"}>
            {up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {Math.abs(delta).toFixed(1)}%
          </b>
        )}{" "}
        {sub}
      </small>
    </section>
  );
}
export function Table({
  headers,
  rows,
  size = 10,
}: {
  headers: string[];
  rows: ReactNode[][];
  size?: number;
}) {
  const [i, set] = useState(0);
  const page = Math.min(i, Math.max(0, Math.ceil(rows.length / size) - 1));
  if (!rows.length)
    return <p className="empty">No records match this selection.</p>;
  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(page * size, page * size + size).map((r, j) => (
              <tr key={j}>
                {r.map((x, k) => (
                  <td key={k}>{x}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > size && (
        <div className="pager">
          <small>
            {page * size + 1}–{Math.min((page + 1) * size, rows.length)} of{" "}
            {fmt(rows.length)}
          </small>
          <button
            aria-label="Previous page"
            disabled={!page}
            onClick={() => set(page - 1)}
          >
            <ChevronLeft size={15} />
          </button>
          <button
            aria-label="Next page"
            disabled={(page + 1) * size >= rows.length}
            onClick={() => set(page + 1)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </>
  );
}
export function Bars({
  items,
  color = 0,
}: {
  items: [string, number][];
  color?: number;
}) {
  const max = Math.max(...items.map((v) => v[1]), 1);
  return (
    <div className="bars">
      {items.map(([name, n]) => (
        <div key={name}>
          <span title={name}>{name}</span>
          <div>
            <i
              style={{
                background: palette[color],
                width: (100 * n) / max + "%",
              }}
            />
          </div>
          <b title={fmt(n)}>{compact(n)}</b>
        </div>
      ))}
    </div>
  );
}
export type Series = {
  name: string;
  y: number[];
  bar?: boolean;
  color?: string;
  dash?: boolean;
  fill?: boolean;
};
export function Chart({
  x,
  series,
  height = 250,
  label,
}: {
  x: (string | number)[];
  series: Series[];
  height?: number;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = ref.current!;
    let active = true,
      cleanup = () => {};
    import("plotly.js-basic-dist-min")
      .then(({ default: p }) => {
        if (!active) return;
        const css = getComputedStyle(target);
        const data: Data[] = series.map(
          (s, i) =>
            ({
              name: s.name,
              type: s.bar ? "bar" : "scatter",
              mode: x.length === 1 ? "markers" : "lines",
              x,
              y: s.y,
              line: {
                width: 2.5,
                dash: s.dash ? "dot" : "solid",
                color: s.color || palette[i],
              },
              marker: { color: s.color || palette[i] },
              fill: s.fill ? "tozeroy" : "none",
              fillcolor: (s.color || palette[i]) + "12",
              hovertemplate: "%{y:,.0f}<extra>" + s.name + "</extra>",
            }) as Data,
        );
        p.newPlot(
          target,
          data,
          {
            margin: { l: 50, r: 16, t: 12, b: 36 },
            font: {
              family: "Inter Variable, sans-serif",
              size: 11,
              color: css.getPropertyValue("--muted"),
            },
            height,
            autosize: true,
            showlegend: false,
            hovermode: "x unified",
            hoverlabel: {
              bgcolor: css.getPropertyValue("--paper"),
              font: { color: css.getPropertyValue("--text") },
            },
            paper_bgcolor: "transparent",
            plot_bgcolor: "transparent",
            xaxis: {
              fixedrange: true,
              showgrid: false,
              nticks: innerWidth < 600 ? 4 : 8,
              tickformat:
                typeof x[0] === "string" && /^\d{4}-/.test(x[0])
                  ? "%d %b"
                  : undefined,
              automargin: true,
            },
            yaxis: {
              fixedrange: true,
              gridcolor: css.getPropertyValue("--line"),
              rangemode: "tozero",
              zeroline: false,
              nticks: 6,
              tickformat: "~s",
              automargin: true,
            },
          },
          { displayModeBar: false, responsive: true },
        );
        const ro = new ResizeObserver(() => {
          if (target.clientWidth)
            Promise.resolve(p.Plots.resize(target)).catch(() => {});
        });
        ro.observe(target);
        cleanup = () => {
          ro.disconnect();
          p.purge(target);
        };
      })
      .catch(() => {
        if (active) target.textContent = "Chart unavailable. Please reload.";
      });
    return () => {
      active = false;
      cleanup();
    };
  }, [x, series, height]);
  return (
    <>
      <div className="legend">
        {series.map((s, i) => (
          <span key={s.name}>
            <i style={{ background: s.color || palette[i] }} />
            {s.name}
          </span>
        ))}
      </div>
      <div
        className="plot"
        ref={ref}
        role="img"
        aria-label={label}
        style={{ minHeight: height }}
      />
    </>
  );
}
