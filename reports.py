"""Repeatable scope-specific report pack. All figures come from the frozen release."""

import argparse
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

import pandas as pd
from openpyxl import Workbook
from openpyxl.chart import LineChart, Reference
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen import canvas

from warehouse import bundle

NAVY, BLUE, TEAL, LIGHT, WHITE, GRAY = (
    "102441",
    "215ECD",
    "00776E",
    "EDF4FD",
    "FFFFFF",
    "49627D",
)
OUT = Path("web/reports")


def fmt(x, n=0, u=""):
    return f"{x:,.{n}f}{u}" if pd.notna(x) else "n/a"


def prepare(d, scope):
    frames = {k: pd.DataFrame(v) for k, v in d.items() if isinstance(v, list)}
    hist = pd.concat(
        [frames[k] for k in ["england", "regions", "ae"]], ignore_index=True
    )
    h = hist[hist.code == scope].sort_values("period")
    if h.empty:
        raise ValueError("Use England, an NHS region or a reporting code")
    x = h.iloc[-1]
    p = x.period
    b = frames["bed_totals"].iloc[-1]
    f = frames["forecast"]
    flags = frames["anomalies"]
    peers = frames["ae"]
    peers = peers[
        (peers.period == p)
        & (peers.attend >= 5000)
        & (peers.t1 > 0)
        & (peers.coverage >= 99)
    ].sort_values("performance", ascending=False)
    areas = (
        frames["regions"]
        .query("period == @p")
        .sort_values("performance", ascending=False)
    )
    issues = flags[flags.period == p].sort_values("z", key=abs, ascending=False)
    sections = {
        "Activity": h[
            [
                "period",
                "attend",
                "admit",
                "within4",
                "over4",
                "performance",
                "coverage",
                "dta4",
                "dta12",
                "daily",
                "growth",
                "pressure",
            ]
        ],
        "Regions": areas,
        "Peer group": peers,
        "England beds": frames["bed_totals"],
        "Projections": f[f.scope == scope],
        "Monthly flags": issues,
        "Local flags": flags[flags.code == scope],
        "Simulation": frames["example"],
        "Winter": frames["daily"],
        "Model tests": pd.DataFrame(
            [
                dict(metric=k, model=m, selected=m == v["winner"], **stats)
                for k, v in d["models"]["models"].items()
                for m, stats in v["test"].items()
            ]
        ),
        "Sources": pd.DataFrame(
            json.loads(Path("docs/sources.json").read_text()).values()
        )[["feed", "period", "title", "url", "retrieved", "sha256"]],
    }
    summary = [
        f"{fmt(x.attend)} A&E visits and {fmt(x.admit)} emergency admissions in {p}. Daily average volume was {fmt(x.daily)}. Annual change in visits was {fmt(x.growth, 1, '%')}.",
        f"{fmt(x.performance, 1, '%')} of timed attendances finished within four hours. Timing coverage was {fmt(x.coverage, 1, '%')}. There were {fmt(x.dta12)} waits over 12 hours after a decision to admit.",
        f"England general and acute occupancy was {100 * b.used_acute / b.open_acute:.1f}% in the quarter to {b.period}. The separate winter daily series covers {frames['daily'].day.min()} to {frames['daily'].day.max()}.",
        f"Across England, the daily volume comparison by month since 2022 gave p = {d['statistics']['kruskal_p']:.3f} (Kruskal-Wallis). Serial dependence limits inference. Inspect the daily average before attributing peaks to seasonality.",
        f"{len(issues)} measure-level flags across providers and areas in {p}. Check returns, reorganisations and seasonal effects before interpreting large changes.",
        "Four-hour performance uses within / (within + over). DTA waits start after the decision to admit. Emergency admissions include routes outside A&E.",
        "Peer group includes providers reporting Type 1 activity, at least 5,000 visits and 99% timing coverage. It is not adjusted for case mix.",
        "Pressure is a project index using four-hour shortfall, delay rate and annual growth. Review the components before interpreting the score.",
        "The simulation uses a 10% rise in emergency admissions, five days per admission, 90% occupancy and 1,500 extra beds. It excludes electives, transfers and staffing.",
        "Sources include NHS England monthly A&E, overnight KH03 and winter situation reports. Rates are percentages on a 0 to 100 scale. Missing observations remain blank.",
    ]
    return h, x, sections, summary


def workbook(path, scope, sections, summary):
    book = Workbook()
    front = book.active
    front.title = "Briefing"

    def band(sh, row, width, text, color=NAVY):
        sh.merge_cells(start_row=row, end_row=row, start_column=1, end_column=width)
        c = sh.cell(row, 1, text)
        c.font = Font(name="Calibri", size=14, bold=True, color=WHITE)
        c.fill = PatternFill("solid", fgColor=color)
        c.alignment = Alignment(vertical="center", indent=1)
        sh.row_dimensions[row].height = 31

    front.sheet_view.showGridLines = False
    for c in "ABCDEFGH":
        front.column_dimensions[c].width = 16
    band(
        front,
        1,
        8,
        "NHS Insight    /    "
        + scope
        + "    /    "
        + sections["Activity"].period.max(),
    )
    band(front, 2, 8, "Monthly briefing    •    Independent educational analysis", TEAL)
    for i, text in enumerate(summary, 4):
        front.merge_cells(start_row=i, end_row=i, start_column=1, end_column=8)
        c = front.cell(i, 1, text)
        c.alignment = Alignment(vertical="center", wrap_text=True, indent=1)
        c.font = Font(name="Calibri", color=NAVY, size=11)
        c.fill = PatternFill("solid", fgColor=LIGHT if i % 2 == 0 else WHITE)
        front.row_dimensions[i].height = 38
    for name, a in sections.items():
        sh = book.create_sheet(name)
        sh.sheet_view.showGridLines = False
        band(sh, 1, max(4, len(a.columns)), name + "    /    NHS Insight")
        sh.append(list(a.columns))
        for c in sh[2]:
            c.font = Font(color=WHITE, bold=True)
            c.fill = PatternFill("solid", fgColor=TEAL)
        sh.row_dimensions[2].height = 22
        for row in a.itertuples(index=False, name=None):
            sh.append([None if pd.isna(v) else v for v in row])
        for j, col in enumerate(a.columns, 1):
            sh.column_dimensions[get_column_letter(j)].width = min(
                52,
                max(
                    15, len(col) + 4, max((len(str(v)) for v in a[col]), default=0) + 2
                ),
            )
            for cell in list(sh.columns)[j - 1][2:]:
                if cell.data_type == "f":
                    cell.data_type = "s"
                if cell.row % 2 == 0:
                    cell.fill = PatternFill("solid", fgColor=LIGHT)
                if isinstance(cell.value, (int, float)):
                    cell.number_format = (
                        "#,##0.00"
                        if col
                        not in [
                            "attend",
                            "admit",
                            "within4",
                            "over4",
                            "via",
                            "other",
                            "dta4",
                            "dta12",
                        ]
                        else "#,##0"
                    )
        sh.freeze_panes = "B3"
        sh.auto_filter.ref = f"A2:{get_column_letter(len(a.columns))}{len(a) + 2}"
    for col, location, label in [
        (2, "A15", "Monthly attendances"),
        (3, "E15", "Emergency admissions"),
    ]:
        chart = LineChart()
        sh = book["Activity"]
        last = sh.max_row
        chart.add_data(
            Reference(sh, min_col=col, min_row=max(3, last - 23), max_row=last)
        )
        chart.set_categories(
            Reference(sh, min_col=1, min_row=max(3, last - 23), max_row=last)
        )
        chart.title = label
        chart.width = 11.5
        chart.height = 7
        chart.legend = None
        chart.series[0].graphicalProperties.line.solidFill = BLUE if col == 2 else TEAL
        front.add_chart(chart, location)
    book.save(path)


def pdf(path, scope, h, x, t, summary):
    c = canvas.Canvas(str(path), pagesize=A4)
    c.setTitle("Emergency care management briefing | " + scope)

    def rect(x, y, w, h, col):
        c.setFillColor(HexColor("#" + col))
        c.rect(x, 842 - y - h, w, h, fill=1, stroke=0)

    def text(x, y, s, size=10, col=NAVY, bold=False):
        c.setFillColor(HexColor("#" + col))
        c.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        c.drawString(x, 842 - y, str(s))

    def para(y, s):
        for i, line in enumerate(simpleSplit(s, "Helvetica", 10, 510)):
            text(40, y + i * 14, line, 10, GRAY)

    def header(i, title):
        rect(0, 0, 596, 82, NAVY)
        text(
            40,
            32,
            "NHS INSIGHT    /    EMERGENCY CARE                                      "
            + scope.upper()
            + "    /    "
            + x.period,
            10,
            WHITE,
            True,
        )
        text(40, 62, title, 21, WHITE, True)
        rect(40, 795, 515, 1, LIGHT)
        text(
            40,
            812,
            "PRATHAM GAJJAR    /    Independent educational analysis    /    No NHS affiliation or clinical use",
            8,
            GRAY,
        )
        text(523, 812, f"0{i} / 03", 8, TEAL, True)

    def heading(y, s):
        text(40, y, s, 14, BLUE, True)

    def grid(y, columns, rows, positions):
        for i, row in enumerate([columns] + rows):
            rect(40, y + i * 20, 515, 20, NAVY if not i else LIGHT if i % 2 else WHITE)
            for pos, v in zip(positions, row, strict=True):
                text(pos, y + 14 + i * 20, v, 9, WHITE if not i else NAVY, not i)

    header(1, "Monthly management briefing")
    for i, (l, v) in enumerate(
        [
            ("A&E visits", fmt(x.attend)),
            ("Admissions", fmt(x.admit)),
            ("Within 4h", fmt(x.performance, 1, "%")),
            ("Pressure index", fmt(x.pressure, 1)),
        ]
    ):
        a = 40 + i * 130
        rect(a, 102, 125, 63, LIGHT)
        text(a + 8, 123, l, 10, GRAY)
        text(a + 8, 149, v, 17, NAVY, True)
    para(192, summary[0])
    para(232, summary[1])
    heading(290, "Last 12 reported months")
    grid(
        306,
        ["Month", "A&E visits", "Per day", "Admissions", "Within 4h", "DTA >12h"],
        [
            [
                r.period,
                fmt(r.attend),
                fmt(r.daily),
                fmt(r.admit),
                fmt(r.performance, 1, "%"),
                fmt(r.dta12),
            ]
            for r in h.tail(12).itertuples()
        ],
        [48, 124, 215, 290, 386, 480],
    )
    heading(600, "Capacity and seasonal context")
    para(627, summary[2])
    para(667, summary[3])
    para(725, summary[7])
    c.showPage()
    header(2, "Regional and provider comparisons")
    heading(114, "Reporting regions")

    def comparison(y, a):
        grid(
            y,
            ["Area or code", "Visits", "Admissions", "Within 4h", "Pressure"],
            [
                [
                    r.code,
                    fmt(r.attend),
                    fmt(r.admit),
                    fmt(r.performance, 1, "%"),
                    fmt(r.pressure, 1),
                ]
                for r in a.itertuples()
            ],
            [47, 205, 290, 390, 476],
        )

    comparison(128, t["Regions"])
    if t["Regions"].empty:
        para(175, "Comparable regional coverage begins in April 2019.")
    heading(323, "Eight highest-volume reporting peers")
    comparison(337, t["Peer group"].nlargest(8, "attend"))
    para(539, summary[6])
    heading(595, "Review items across reporting areas")
    para(615, summary[4])
    grid(
        646,
        ["Code", "Metric", "Observed", "Expected", "Robust z"],
        [
            [r.code, r.metric, fmt(r.observed, 1), fmt(r.expected, 1), fmt(r.z, 2)]
            for r in t["Monthly flags"].head(4).itertuples()
        ],
        [47, 170, 290, 390, 485],
    )
    para(
        767,
        "Flags use absolute robust z scores of at least 3.5 on annual changes. See the workbook for scope details.",
    )
    c.showPage()
    header(3, "Demand outlook and planning assumptions")
    heading(116, "Next three months by measure")
    f = t["Projections"]
    grid(
        132,
        ["Month", "Measure", "Estimate", "Lower", "Upper", "Method"],
        [
            [
                r.period,
                r.metric,
                fmt(r.estimate, 1),
                fmt(r.low, 1),
                fmt(r.high, 1),
                r.model,
            ]
            for r in f[f.metric != "Acute occupancy"]
            .groupby("metric")
            .head(3)
            .itertuples()
        ],
        [48, 117, 211, 295, 372, 449],
    )
    if f.empty:
        para(
            198,
            "No current forecast meets the minimum reporting history for this scope.",
        )
    para(
        360,
        "England bands use the 90th percentile of absolute validation errors. Local bands use seasonal errors. Forecasts can miss shocks or changes in reporting. Performance estimates are percentages.",
    )
    heading(415, "England scenario    /    " + t["Simulation"].period.iloc[0])
    para(438, summary[8])
    sim = t["Simulation"]
    para(
        478,
        f"Estimated shortfall falls from {fmt(sim.gap.sum())} to {fmt(sim.remaining.sum())} bed equivalents. Review length of stay and regional demand assumptions before interpreting this illustration.",
    )
    heading(540, "Definitions and sources")
    para(565, summary[5])
    para(610, summary[9])
    para(
        660,
        "Contains public sector information licensed under the Open Government Licence v3.0. Data can be revised. Earlier providers may have merged. The companion workbook lists file URLs and retrieval dates.",
    )
    text(40, 725, "Open the interactive dashboard", 11, BLUE, True)
    c.linkURL(
        "https://gajjarpratham001-web.github.io/NHS-Insight/", (40, 110, 280, 131)
    )
    c.showPage()
    c.save()


def build(scope="England", out=OUT):
    out.mkdir(parents=True, exist_ok=True)
    d = bundle()
    h, x, sections, summary = prepare(d, scope)
    pdf(out / "management.pdf", scope, h, x, sections, summary)
    workbook(out / "management.xlsx", scope, sections, summary)
    sections["Projections"].to_csv(out / "forecasts.csv", index=False)
    if scope == "England":
        pd.DataFrame(d["forecast"]).to_csv(out / "forecasts.csv", index=False)
        with ZipFile(out / "bi-tables.zip", "w", ZIP_DEFLATED) as z:
            for k, v in d.items():
                if isinstance(v, list):
                    a = pd.DataFrame(v)
                    z.writestr(k + ".csv", a.to_csv(index=False))
                    z.writestr(k + ".parquet", a.to_parquet(index=False))
            z.write("docs/sources.json", "sources.json")
            z.write("docs/benchmarks.csv", "benchmarks.csv")


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--scope", default="England")
    cli.add_argument("--out", type=Path)
    opt = cli.parse_args()
    build(
        opt.scope,
        opt.out or (OUT if opt.scope == "England" else Path("reports") / opt.scope),
    )
