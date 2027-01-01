"""Shared analytical layer for Streamlit, exports, SQL and the static dashboard."""

import gzip
import json
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd
from scipy.optimize import linprog
from scipy.stats import kruskal, spearmanr

from etl import fields, regions
from fetch import OUT

BUNDLE = Path("web/insight.json.gz")


def divide(a, b):
    return a / b.where(b > 0)


def enrich(a):
    a = (
        a.drop(columns=["last_year"], errors="ignore")
        .sort_values(["code", "period"])
        .copy()
    )
    a["performance"] = 100 * divide(a.within4, a.within4 + a.over4)
    a["delay_rate"] = 100 * divide(a.dta12, a.admit)
    a["coverage"] = 100 * divide(a.within4 + a.over4, a.attend)
    a["daily"] = a.attend / pd.to_datetime(a.period).dt.daysinmonth
    prev = a[["code", "period", "attend"]].copy()
    prev.period = (pd.to_datetime(prev.period) + pd.DateOffset(years=1)).dt.strftime(
        "%Y-%m"
    )
    a = a.merge(
        prev.rename(columns={"attend": "last_year"}),
        on=["code", "period"],
        how="left",
        validate="1:1",
    )
    a["growth"] = 100 * (divide(a.attend, a.last_year) - 1)
    a["pressure"] = pressure(a)
    return a


def pressure(a, weights=(50, 30, 20), benchmark=95):
    if min(weights) < 0 or sum(weights) <= 0:
        raise ValueError("Invalid weights")
    factors = [(benchmark - a.performance) / 40, a.delay_rate / 20, a.growth / 20]
    return sum(w * x.clip(0, 1) for w, x in zip(weights, factors)) * 100 / sum(weights)


def aggregate(a, group):
    grouped = a.groupby(["period", group])
    s = grouped[fields].sum(min_count=1).reset_index()
    s["providers"] = grouped.size().values
    return enrich(s.rename(columns={group: "code"}))


def detect(a):
    # Seasonal differences require the exact prior year. Reference window excludes current residual.
    out = []
    for metric, floor in [
        ("attend", 100),
        ("admit", 50),
        ("performance", 1.5),
        ("dta12", 30),
    ]:
        for code, g in a.groupby("code"):
            if len(g) < 37:
                continue
            y = g.set_index(pd.to_datetime(g.period))[metric].reindex(
                pd.date_range(g.period.min(), g.period.max(), freq="MS")
            )
            residual = y.diff(12)
            rolling = residual.shift(1).rolling(24, min_periods=18)
            med = rolling.median()
            mad = rolling.apply(
                lambda x: np.nanmedian(np.abs(x - np.nanmedian(x))), raw=True
            )
            expected = y.shift(12) + med
            expected = expected.clip(0, 100 if metric == "performance" else None)
            z = (y - expected) / (mad * 1.4826).clip(lower=floor)
            iqr = rolling.quantile(0.75) - rolling.quantile(0.25)
            for t in z[z.abs() >= 3.5].index:
                out.append(
                    {
                        "code": code,
                        "period": t.strftime("%Y-%m"),
                        "metric": metric,
                        "observed": y[t],
                        "expected": expected[t],
                        "delta": y[t] - expected[t],
                        "pct": (y[t] / expected[t] - 1) * 100
                        if expected[t] > 0
                        else None,
                        "z": z[t],
                        "severity": "High" if abs(z[t]) >= 5 else "Review",
                        "iqr_check": bool(
                            abs(y[t] - expected[t]) > max(2 * iqr[t], 3 * floor)
                        ),
                    }
                )
    return pd.DataFrame(out).sort_values("period", ascending=False)


def simulate(
    plan,
    change=10,
    stay=5,
    capacity=0,
    budget=1500,
    target=90,
    priority="",
    minimum=0,
    maximum=1500,
    seed=31,
):
    if not (
        -90 <= change <= 200
        and 0.1 <= stay <= 30
        and -90 <= capacity <= 100
        and 1 <= target <= 100
        and 0 <= minimum <= maximum
        and budget >= 0
    ):
        raise ValueError("Invalid scenario")
    result = plan.copy()
    v = plan.forecast.to_numpy() * (1 + change / 100)
    cap = plan.beds.to_numpy() * (1 + capacity / 100)
    requirement = v * stay / (plan.days.to_numpy() * target / 100)
    gap = np.maximum(0, requirement - cap)
    priority_weight = np.where(plan.region == priority, 2, 1)
    weight = priority_weight * (1 + gap / cap)
    bounds = [(min(minimum, g), min(maximum, g)) for g in gap]
    if sum(x[0] for x in bounds) > budget + 1e-7:
        raise ValueError("Budget below required floors")
    sol = linprog(
        -weight, A_ub=[np.ones(len(plan))], b_ub=[budget], bounds=bounds, method="highs"
    )
    if not sol.success:
        raise ValueError(sol.message)
    equal = np.minimum(np.minimum(gap, maximum), budget / len(plan))
    samples = np.random.default_rng(seed).triangular(
        plan.low.to_numpy(),
        plan.forecast.to_numpy(),
        plan.high.to_numpy(),
        (2000, len(plan)),
    ) * (1 + change / 100)
    draws = np.maximum(
        0, samples * stay / (plan.days.to_numpy() * target / 100) - cap - sol.x
    )
    result["simulated"] = v
    result["capacity"] = cap
    result["required"] = requirement
    result["gap"] = gap
    result["allocated"] = sol.x
    result["remaining"] = gap - sol.x
    result["equal_remaining"] = gap - equal
    result["occupancy"] = 100 * v * stay / plan.days / (cap + sol.x)
    result["p90_gap"] = np.quantile(draws, 0.9, axis=0)
    return result


def save_bundle(tables, stats):
    rec = {
        k: json.loads(v.to_json(orient="records", double_precision=5))
        for k, v in tables.items()
    }
    for k in ["quality", "models"]:
        rec[k] = json.loads((OUT / (k + ".json")).read_text())
    rec["statistics"] = stats
    BUNDLE.write_bytes(
        gzip.compress(
            json.dumps(rec, allow_nan=False, separators=(",", ":")).encode(), mtime=0
        )
    )


def data():
    return json.loads(gzip.decompress(BUNDLE.read_bytes()))


def build():
    t = {
        k: pd.read_parquet(OUT / (k + ".parquet"))
        for k in [
            "ae",
            "england",
            "beds",
            "bed_totals",
            "sites",
            "forecast",
            "daily",
            "reconciliation",
        ]
    }
    a = enrich(t["ae"])
    n = enrich(t["england"].assign(code="England"))
    r = aggregate(a[a.period >= "2019-04"], "region")
    b = t["beds"]
    f = t["forecast"]
    t.update(ae=a, england=n, regions=r)
    t["anomalies"] = detect(pd.concat([a[a.t1 > 0], n, r], ignore_index=True))
    # Three complete months per calendar quarter, no repetition of quarter values.
    ae = n.assign(quarter=pd.to_datetime(n.period).dt.to_period("Q"))
    q = ae.groupby("quarter").agg(
        count=("attend", "size"),
        attend=("attend", "sum"),
        admit=("admit", "sum"),
        within4=("within4", "sum"),
        over4=("over4", "sum"),
    )
    q["period"] = q.index.to_timestamp(how="end").strftime("%Y-%m")
    matched = q[q["count"] == 3].merge(t["bed_totals"], on="period")
    occ = 100 * divide(matched.used_acute, matched.open_acute)
    performance = 100 * divide(matched.within4, matched.within4 + matched.over4)
    t["quarterly"] = matched[["period", "attend", "admit"]].assign(
        occupancy=occ, performance=performance
    )
    stats = {
        "quarters": len(matched),
        "occupancy_vs_performance": float(spearmanr(occ, performance).statistic),
        "occupancy_vs_admissions": float(spearmanr(occ, matched.admit).statistic),
    }
    seasonal = n[n.period >= "2022-01"]
    h, p = kruskal(
        *[g.daily.values for _, g in seasonal.groupby(seasonal.period.str[-2:])]
    )
    stats.update(kruskal_h=float(h), kruskal_p=float(p))
    target = f.query("metric=='Admissions'").period.min()
    plan = f[
        (f.period == target)
        & (f.metric == "Admissions")
        & f.scope.isin(regions.values())
    ][["scope", "low", "estimate", "high"]].rename(
        columns={"scope": "region", "estimate": "forecast"}
    )
    plan = plan.merge(
        b[b.period == b.period.max()].groupby("region").open_acute.sum().rename("beds"),
        on="region",
    )
    plan["days"] = pd.Timestamp(target).days_in_month
    plan["period"] = target
    assert len(plan) == 7
    t["plan"] = plan
    t["example"] = simulate(plan)
    t["providers"] = a.drop_duplicates("code", keep="last")[
        ["code", "name", "region"]
    ].merge(
        a.groupby("code").period.agg(first="min", last="max", months="size"), on="code"
    )
    t["providers"]["span"] = t["providers"].apply(
        lambda x: len(pd.date_range(x["first"], x["last"], freq="MS")), axis=1
    )
    save_bundle(t, stats)
    db = duckdb.connect("data/insight.duckdb")
    for name, frame in t.items():
        db.register("incoming", frame)
        db.execute(f'create or replace table "{name}" as select * from incoming')
        db.unregister("incoming")
    db.execute("create unique index if not exists ae_key on ae(code,period)")
    print(stats, t["anomalies"].shape, t["providers"].shape, plan)
    db.close()


if __name__ == "__main__":
    build()
