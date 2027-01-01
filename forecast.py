"""Expanding-origin backtests. No fitted transform uses future observations."""

import json
import warnings
from datetime import UTC, datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from statsmodels.tsa.seasonal import STL
from statsmodels.tsa.statespace.sarimax import SARIMAX
from xgboost import DMatrix, XGBRegressor

from fetch import OUT

NAMES = [
    "Month sine",
    "Month cosine",
    "Quarter",
    "Days",
    "Winter",
    "Previous",
    "Year ago",
    "3-month mean",
    "12-month mean",
    "3-month SD",
    "Trend index",
]


def features(y, t, i):
    return [
        np.sin(t.month * np.pi / 6),
        np.cos(t.month * np.pi / 6),
        t.quarter,
        t.days_in_month,
        int(t.month in (12, 1, 2)),
        y[-1],
        y[-12],
        np.mean(y[-3:]),
        np.mean(y[-12:]),
        np.std(y[-3:]),
        i,
    ]


def fit(series, horizon=12, cap=np.inf):
    if (
        len(series) < 36
        or series.isna().any()
        or not series.index.equals(
            pd.date_range(series.index[0], periods=len(series), freq="MS")
        )
    ):
        raise ValueError("Require 36+ continuous months")
    y = series.to_numpy(dtype=float)
    x = np.array([features(y[:i], series.index[i], i) for i in range(12, len(y))])
    future = pd.date_range(
        series.index[-1] + pd.offsets.MonthBegin(), periods=horizon, freq="MS"
    )
    results = {
        "Historical mean": np.repeat(y.mean(), horizon),
        "Seasonal naive": y[-12:][:horizon],
        "Moving average": np.repeat(y[-3:].mean(), horizon),
    }
    models = {
        "Linear regression": LinearRegression(),
        "Random forest": RandomForestRegressor(
            n_estimators=70, min_samples_leaf=2, random_state=42, n_jobs=1
        ),
        "XGBoost": XGBRegressor(
            n_estimators=65, max_depth=3, learning_rate=0.07, random_state=42, n_jobs=1
        ),
    }
    for name, m in models.items():
        m.fit(x, y[12:])
        history = list(y)
        for t in future:
            pred = m.predict(np.array([features(history, t, len(history))]))[0]
            history.append(float(np.clip(pred, 0, cap)))
        results[name] = history[len(y) :]
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        scale = max(1, y.mean())
        models["Holt-Winters"] = ExponentialSmoothing(
            y / scale,
            seasonal_periods=12,
            seasonal="add",
            trend="add",
            damped_trend=True,
        ).fit(optimized=True)
        models["SARIMA"] = SARIMAX(
            y / scale, order=(1, 0, 0), seasonal_order=(0, 1, 0, 12), trend="c"
        ).fit(disp=False, maxiter=120)
        for name in ["Holt-Winters", "SARIMA"]:
            results[name] = models[name].forecast(horizon) * scale
    models["scale"] = scale
    return pd.DataFrame(results, index=future).clip(0, cap), models, x


def metrics(y, p, scale):
    e = np.abs(np.array(y) - np.array(p))
    return {
        "mae": round(float(e.mean()), 3),
        "rmse": round(float(np.sqrt(np.mean(e**2))), 3),
        "wape": round(float(100 * sum(e) / sum(y)), 3) if sum(y) else None,
        "mase": round(float(e.mean() / scale), 3) if scale else None,
    }


def evaluate(s, name):
    cap = 100 if name == "Performance" else np.inf
    blocks = []
    for k in [36, 30, 24, 12]:
        pred, _, _ = fit(s.iloc[:-k], 12, cap)
        blocks.append(pred)
    validation = pd.concat(blocks[:-1])
    test = blocks[-1]

    def evaluate_frame(frame, train):
        y = s.loc[frame.index].values
        scale = train.diff(12).abs().mean()
        return {n: metrics(y, frame[n], scale) for n in frame}

    v = evaluate_frame(validation, s.iloc[:-36])
    ts = evaluate_frame(test, s.iloc[:-12])
    winner = min(v, key=lambda n: v[n]["mae"])
    width = float(
        np.quantile(
            abs(validation[winner].values - s.loc[validation.index].values),
            0.9,
            method="higher",
        )
    )
    future, models, x = fit(s, 12, cap)
    joblib.dump((models, s, winner, width), f"models/{name}.joblib", compress=3)
    y = s.loc[test.index]
    explain = models["XGBoost"].get_booster()
    group = explain.predict(DMatrix(x), pred_contribs=True)
    fi = np.mean(np.abs(group[:, :-1]), axis=0)
    values = features(s.values, future.index[0], len(s))
    attr = explain.predict(DMatrix(np.array([values])), pred_contribs=True)[0]
    report = {
        "winner": winner,
        "validation": v,
        "test": ts,
        "validationStart": validation.index[0].strftime("%Y-%m"),
        "testStart": test.index[0].strftime("%Y-%m"),
        "start": s.index[0].strftime("%Y-%m"),
        "end": s.index[-1].strftime("%Y-%m"),
        "coverage": round(float((abs(test[winner] - y) <= width).mean() * 100), 1),
        "width": width,
        "backtest": [
            {
                "period": t.strftime("%Y-%m"),
                "actual": float(y[t]),
                "prediction": float(test.loc[t, winner]),
                "naive": float(test.loc[t, "Seasonal naive"]),
            }
            for t in test.index
        ],
        "shap": [
            {
                "feature": f,
                "mean": float(fi[j]),
                "contribution": float(attr[j]),
                "value": float(values[j]),
            }
            for j, f in enumerate(NAMES)
        ],
        "expected": float(attr[-1]),
        "xgb": float(attr.sum()),
        "points": group[:, :-1].round(3).tolist(),
    }
    rows = [
        {
            "scope": "England",
            "metric": name,
            "period": t.strftime("%Y-%m"),
            "estimate": v,
            "low": max(0, v - width),
            "high": min(cap, v + width),
            "model": winner,
        }
        for t, v in future[winner].items()
    ]
    print(name, winner, ts[winner], report["coverage"], flush=True)
    return report, rows


def baseline(s, scope, name, h=3, lag=12):
    if len(s) < lag * 3 or s.isna().any():
        return []
    delta = s.diff(lag).dropna()
    width = delta.abs().quantile(0.9, interpolation="higher")
    return [
        {
            "scope": scope,
            "metric": name,
            "period": t.strftime("%Y-%m"),
            "estimate": v,
            "low": max(v - width, 0),
            "high": min(
                100 if lag == 4 or name == "Performance" else np.inf, v + width
            ),
            "model": "Seasonal naive",
        }
        for t, v in zip(
            pd.date_range(
                s.index[-1] + pd.DateOffset(months=12 // lag),
                periods=h,
                freq="MS" if lag == 12 else "3MS",
            ),
            s.iloc[-lag:].values,
        )
    ]


def run():
    Path("models").mkdir(exist_ok=True)
    n = pd.read_parquet(OUT / "england.parquet")
    n.index = pd.to_datetime(n.period)
    n["performance"] = 100 * n.within4 / (n.within4 + n.over4)
    reports = {}
    forecasts = []
    for key, metric in [
        ("attend", "Attendances"),
        ("admit", "Admissions"),
        ("performance", "Performance"),
    ]:
        report, rows = evaluate(n[key], metric)
        reports[metric] = report
        forecasts.extend(rows)
        stl = STL(n[key], period=12, robust=True).fit()
        reports[metric]["stl"] = (
            pd.DataFrame(
                {
                    "period": n.period,
                    "trend": stl.trend,
                    "seasonal": stl.seasonal,
                    "residual": stl.resid,
                }
            )
            .round(3)
            .to_dict("records")
        )
    a = pd.read_parquet(OUT / "ae.parquet")
    months = pd.date_range(end=pd.Timestamp(a.period.max()), periods=36, freq="MS")
    for key in ["code", "region"]:
        for scope, g in a.groupby(key):
            if len(g) < 36:
                continue
            totals = g.groupby("period")[["attend", "admit", "within4", "over4"]].sum(
                min_count=1
            )
            totals["performance"] = (
                100
                * totals.within4
                / (totals.within4 + totals.over4).replace(0, np.nan)
            )
            for field, metric in [
                ("attend", "Attendances"),
                ("admit", "Admissions"),
                ("performance", "Performance"),
            ]:
                s = totals[field].copy()
                s.index = pd.to_datetime(s.index)
                s = s.reindex(months)
                if s.min() > 0:
                    forecasts.extend(baseline(s, scope, metric))
    beds = pd.read_parquet(OUT / "bed_totals.parquet")
    occupancy = 100 * beds.used_acute / beds.open_acute
    occupancy.index = pd.to_datetime(beds.period)
    forecasts.extend(baseline(occupancy, "England", "Acute occupancy", 4, 4))
    (OUT / "models.json").write_text(
        json.dumps(
            {"trained": datetime.now(UTC).isoformat(), "models": reports},
            allow_nan=False,
        )
    )
    pd.DataFrame(forecasts).to_parquet(OUT / "forecast.parquet", index=False)


if __name__ == "__main__":
    run()
