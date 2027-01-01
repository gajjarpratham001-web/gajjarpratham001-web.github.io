"""Local interactive workbench for the public aggregate release."""

from pathlib import Path

import duckdb
import pandas as pd
import plotly.express as px
import streamlit as st

from analytics import pressure, simulate
from reports import fmt
from warehouse import bundle, local

st.set_page_config(page_title="NHS Insight", layout="wide")
db = Path("data/insight.duckdb")
PAGES = [
    "Executive overview",
    "Trust benchmarking",
    "A&E waiting times",
    "Emergency admissions",
    "Seasonal demand",
    "Demand forecasting",
    "Bed capacity",
    "Operational pressure",
    "Anomaly detection",
    "Geography",
    "Resource allocation",
    "Explainable AI",
    "Management reports",
    "Data quality",
    "Model performance",
    "About and methodology",
]


@st.cache_resource
def read(stamp):
    if not db.exists() or db.stat().st_mtime < stamp:
        local(db)
    d = bundle()
    with duckdb.connect(str(db), read_only=True) as con:
        return {
            k: con.table(k).df() if isinstance(v, list) else v for k, v in d.items()
        }


data = read(Path("web/insight.json.gz").stat().st_mtime)
a, n, r, f, d, b = (
    data[k] for k in ["ae", "england", "regions", "forecast", "daily", "bed_totals"]
)
st.sidebar.title("NHS Insight")
page = st.sidebar.radio("Emergency care in England", PAGES)
i = PAGES.index(page)
st.title(page)
st.caption(
    "Independent educational analysis · NHS England aggregate data · No NHS affiliation or clinical use"
)
st.sidebar.caption(
    "Monthly series through " + n.period.max() + " · Data can be revised"
)
regions = ["England", *sorted(r.code.unique())]
names = data["providers"].set_index("code").name.to_dict()


def label(c):
    return c + " · " + names[c] if c in names else c


def series(scope):
    return (
        n
        if scope == "England"
        else (r if scope in regions else a).query("code==@scope")
    ).sort_values("period")


def plot(frame, x, y, title, color=None):
    if frame.empty:
        st.info("No eligible observations for this selection.")
        return
    chart = px.line(
        frame,
        x=x,
        y=y,
        color=color,
        markers=len(frame) <= 36,
        title=title,
        color_discrete_sequence=["#215ecd", "#078579", "#7157cd"],
    )
    chart.update_layout(
        height=340, margin={"l": 5, "r": 5, "t": 50, "b": 10}, legend_title_text=None
    )
    st.plotly_chart(chart, width="stretch")


def show(rows, name):
    st.dataframe(rows, hide_index=True, width="stretch")
    st.download_button(
        "Download " + name, rows.to_csv(index=False), name + ".csv", "text/csv"
    )


def tiles(items):
    for col, (k, v) in zip(st.columns(len(items)), items.items()):
        col.metric(k, v, border=True)


if i in [0, 1, 2, 3, 4, 7, 8, 9, 12]:
    scope = st.sidebar.selectbox(
        "Reporting area",
        regions + ([] if i in [1, 9] else list(names)),
        format_func=label,
    )
    h = series(scope)
    choices = sorted(h.period.unique(), reverse=True)
    if i == 9:
        choices = [p for p in choices if p >= "2019-04"]
    period = st.sidebar.selectbox("Through month", choices)
    h = h[h.period <= period]
    x = h.iloc[-1]
    peers = a[(a.period == period) & ((scope == "England") | (a.region == scope))]
    st.subheader(label(scope) + " · " + period)
if i in [5, 11, 14]:
    metric = st.selectbox("Measure", ["Attendances", "Admissions", "Performance"])
    m = data["models"]["models"][metric]
if i in [0, 12]:
    tiles(
        {
            "Visits": fmt(x.attend),
            "Admissions": fmt(x.admit),
            "Within 4h": fmt(x.performance, 1, "%"),
            "12h+ after decision": fmt(x.dta12),
        }
    )
    st.info(
        f"Year-on-year change in attendance volume was {fmt(x.growth, 1, '%')}. Timing coverage was {fmt(x.coverage, 1, '%')}. The project pressure score was {fmt(x.pressure, 1)} out of 100."
    )
    plot(h, "period", ["attend", "admit"], "Monthly activity")
    if i == 12:
        st.subheader("National reports · latest release")
        for path in sorted(Path("web/reports").glob("*")):
            st.download_button(path.name, path.read_bytes(), path.name)
        st.caption(
            'For a scoped PDF and Excel pack use python reports.py --scope "'
            + scope
            + '"'
        )
    show(h, "activity")
elif i == 1:
    volume = st.number_input("Minimum monthly visits", 0, 100000, 5000)
    selected = st.multiselect(
        "Compare codes",
        list(names),
        default=[c for c in ["R0A", "R1H"] if c in names],
        format_func=label,
    )
    k = st.selectbox("Measure", ["performance", "attend", "admit", "dta12"])
    pool = (
        peers[(peers.attend >= volume) & (peers.t1 > 0) & (peers.coverage >= 99)]
        .dropna(subset=[k])
        .copy()
    )
    pool["rank"] = pool[k].rank(ascending=False, method="min")
    pool["percentile"] = pool[k].rank(pct=True, method="max") * 100
    st.caption(
        "Ranking applies to Type 1 reporters with ≥99% timing coverage. No clinical quality inference. Comparison lines include any selected code."
    )
    plot(
        a[(a.period <= period) & a.code.isin(selected)],
        "period",
        k,
        "Selected providers",
        "code",
    )
    show(
        pool.sort_values("rank")[
            [
                "rank",
                "code",
                "name",
                "performance",
                "attend",
                "admit",
                "dta12",
                "percentile",
                "coverage",
            ]
        ],
        "ranking",
    )
elif i == 2:
    goal = st.slider(
        "Reference percentage · 95 is a historical comparator", 50, 100, 95
    )
    j = st.selectbox("Department", ["All", "1", "2", "3"])
    w, o = ("within4", "over4") if j == "All" else ("w" + j, "o" + j)
    y = h[["period", w, o]].copy()
    y["within_pct"] = 100 * y[w] / (y[w] + y[o]).replace(0, float("nan"))
    y["gap_pp"] = y.within_pct - goal
    plot(
        y.assign(reference=goal),
        "period",
        ["within_pct", "reference"],
        "Arrival to departure · percentage",
    )
    show(y, "timed-visits")
elif i == 3:
    plot(h, "period", ["via", "other"], "Emergency admissions by route")
    plot(
        h,
        "period",
        ["dta4", "dta12"],
        "Wait after decision to admit · overlapping thresholds",
    )
    st.subheader("Separate national winter series")
    show(d, "daily-snapshot")
elif i == 4:
    z = h.assign(year=h.period.str[:4], month=h.period.str[5:]).pivot(
        index="year", columns="month", values="daily"
    )
    st.plotly_chart(
        px.imshow(
            z, color_continuous_scale="Blues", title="Average visits per calendar day"
        ),
        width="stretch",
    )
    st.caption(
        f"England since January 2022 · Kruskal-Wallis p = {data['statistics']['kruskal_p']:.3f}. Serial dependence limits inference."
    )
    plot(
        pd.DataFrame(data["models"]["models"]["Attendances"]["stl"]),
        "period",
        ["seasonal", "residual"],
        "England · robust STL components",
    )
elif i == 5:
    scope = st.selectbox("Reporting area", regions + list(names), format_func=label)
    y = f[(f.scope == scope) & (f.metric == metric)]
    st.caption(
        "England uses validation errors. Other scopes use historical seasonal differences and need 36 consecutive positive months."
    )
    plot(
        y, "period", ["estimate", "low", "high"], "Projection and empirical error band"
    )
    show(y, "outlook")
elif i == 6:
    spec = st.selectbox(
        "Overnight sector", ["acute", "all", "mental", "maternity", "learning"]
    )
    y = b.assign(occupancy=100 * b["used_" + spec] / b["open_" + spec])
    plot(y, "period", "occupancy", "Quarterly occupancy · England (%)")
    st.dataframe(f[f.metric == "Acute occupancy"], hide_index=True)
    st.caption(
        "Quarter-end month identifies the whole reporting quarter. Open and used are daily average beds."
    )
    show(y, "beds")
elif i == 7:
    w = [
        st.slider(k, 0, 100, v)
        for k, v in [
            ("Four-hour shortfall", 50),
            ("Decision delays", 30),
            ("Annual visit growth", 20),
        ]
    ]
    st.caption(
        "Custom project score. Inputs saturate at 40 percentage points below 95%, 20 delays per 100 emergency admissions and 20% growth. Missing inputs suppress the score."
    )
    if sum(w):
        y = h.assign(score=pressure(h, w))
        plot(y, "period", "score", "Monthly pressure · 0 to 100")
        show(y[["period", "performance", "delay_rate", "growth", "score"]], "index")
    else:
        st.warning("Select at least one positive weight.")
elif i == 8:
    flags = data["anomalies"]
    st.caption(
        "Review at absolute robust z ≥ 3.5 on annual changes. Investigate reporting changes and disruptions first."
    )
    show(flags[(flags.code == scope) & (flags.period <= period)], "flags")
elif i == 9:
    sites = data["sites"].merge(
        peers[["code", "performance", "attend", "region"]], on="code"
    )
    st.caption(
        "Directory locations by active parent. Measures belong to the parent and do not identify activity at individual sites."
    )
    if not sites.empty:
        st.map(sites, latitude="lat", longitude="lon", zoom=5)
    show(sites, "locations")
elif i == 10:
    st.info(
        "Hypothetical bed equivalents. Inputs exclude elective demand, staffing and transfers. No clinical recommendation."
    )
    c1, c2 = st.columns(2)
    params = {
        "change": c1.slider("Demand change (%)", -25, 50, 10),
        "stay": c1.slider("Mean length of stay", 1.0, 12.0, 5.0, 0.5),
        "capacity": c1.slider("Capacity change (%)", -20, 25, 0),
        "budget": c1.slider("Additional beds", 0, 15000, 1500, 100),
        "target": c2.slider("Occupancy assumption (%)", 70, 100, 90),
        "priority": c2.selectbox("Double priority", ["None"] + regions[1:]),
        "minimum": c2.slider("Regional floor", 0, 1000, 0),
        "maximum": c2.slider("Regional ceiling", 0, 5000, 1500),
    }
    try:
        y = simulate(data["plan"], **params)
        tiles(
            {
                "Gap before": fmt(y.gap.sum()),
                "Remaining": fmt(y.remaining.sum()),
                "Equal-share gap": fmt(y.equal_remaining.sum()),
            }
        )
        st.plotly_chart(
            px.bar(
                y,
                x="region",
                y=["remaining", "allocated"],
                title="Shortfall and allocation",
            ),
            width="stretch",
        )
        show(y, "scenario")
    except ValueError as e:
        st.warning(str(e))
elif i == 11:
    st.info(
        f"XGBoost comparator · {m['expected']:,.2f} baseline to {m['xgb']:,.2f} prediction. The model selected by validation was {m['winner']}. Feature associations are not causes."
    )
    y = pd.DataFrame(m["shap"]).sort_values("mean")
    st.plotly_chart(
        px.bar(
            y,
            y="feature",
            x="contribution",
            orientation="h",
            title="Local TreeSHAP contribution · first forecast month",
        ),
        width="stretch",
    )
    st.caption("Mean is global mean absolute SHAP over fitting rows.")
    show(y, "explanation")
elif i == 13:
    st.subheader("Coverage and exceptions")
    for row in data["quality"]["quality"]:
        st.write(row["feed"].upper(), row["start"], "to", row["end"])
        tiles(
            {
                k: fmt(row[k])
                for k in ["rows", "accepted", "quarantined", "componentRows"]
            }
        )
    st.caption(
        "Time series minus provider sums for national checks. File checks use provider sums minus file totals."
    )
    show(data["reconciliation"], "checks")
elif i == 14:
    st.info(
        f"{m['winner']} selected using validation MAE. Holdout begins {m['testStart']}. Test coverage was {m['coverage']}%."
    )
    plot(
        pd.DataFrame(m["backtest"]),
        "period",
        ["actual", "prediction", "naive"],
        "Unseen months · rolling-origin selection complete",
    )
    stage = st.radio("Window", ["test", "validation"])
    show(pd.DataFrame(m[stage]).T.rename_axis("model").reset_index(), "scores")
else:
    st.markdown(Path("docs/methods.md").read_text(encoding="utf-8"))
