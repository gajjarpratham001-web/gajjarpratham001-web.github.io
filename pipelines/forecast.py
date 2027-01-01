"""As-of weekly forecasts. All predictors are known seven days ahead."""

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import r2_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler


def features(y, holidays):
    i = y.index
    x = pd.DataFrame(index=i)
    for k in range(7):
        x[f"Day {k + 1}"] = (i.weekday == k).astype(int)
    x["Weekend"] = (i.weekday >= 5).astype(int)
    x["Bank holiday"] = i.isin(holidays).astype(int)
    x["Christmas"] = ((i.month == 12) & (i.day == 25)).astype(int)
    x["Winter break"] = (
        (i.month == 12) & (i.day >= 23) | (i.month == 1) & (i.day <= 2)
    ).astype(int)
    x["Month"] = i.month
    x["Annual sine"] = np.sin(2 * np.pi * i.dayofyear / 365.25)
    x["Annual cosine"] = np.cos(2 * np.pi * i.dayofyear / 365.25)
    for n in [7, 14, 21, 28]:
        x[f"{n} day lag"] = y.shift(n)
    for n in [7, 28]:
        x[f"{n} day mean"] = y.shift(7).rolling(n).mean()
    return x


def score(y, p):
    err = np.asarray(y) - np.asarray(p)
    return dict(
        mae=round(np.abs(err).mean(), 1),
        rmse=round(np.sqrt(np.mean(err**2)), 1),
        wape=round(100 * np.abs(err).sum() / np.sum(y), 2) if np.sum(y) else None,
        r2=round(r2_score(y, p), 4) if len(y) > 1 else None,
    )


def predict(x, y, start, keep=False):
    a, b = x.iloc[:start], y.iloc[:start]
    test = x.iloc[start : start + 7]
    results = {
        "Historical mean": np.repeat(b.mean(), 7),
        "Last week": test["7 day lag"].to_numpy(),
        "Rolling mean": test["28 day mean"].to_numpy(),
        "Four weekdays": test[[f"{n} day lag" for n in [7, 14, 21, 28]]]
        .mean(axis=1)
        .values,
    }
    models = {
        "Ridge": make_pipeline(StandardScaler(), Ridge(alpha=10)),
        "Random forest": RandomForestRegressor(
            n_estimators=90,
            min_samples_leaf=2,
            max_features=0.85,
            random_state=31,
            n_jobs=2,
        ),
    }
    for key, m in models.items():
        m.fit(a, b)
        results[key] = np.maximum(0, m.predict(test))
    return pd.DataFrame(results, index=test.index).round().astype(
        int
    ), models if keep else None


def train(series, holidays, name, save=True):
    if (
        len(series) < 140
        or series.isna().any()
        or not series.index.equals(pd.date_range(series.index[0], series.index[-1]))
    ):
        raise ValueError("Need 140+ consecutive days")
    y = series.reindex(pd.date_range(series.index[0], periods=len(series) + 7))
    x = features(y, holidays).dropna()
    y = y.loc[x.index]
    n = len(x) - 7
    folds = pd.concat([predict(x, y, j)[0] for j in range(n - 84, n, 7)])
    valid, test = folds.iloc[:56], folds.iloc[56:]

    def evaluate(a):
        return {m: score(y.loc[a.index].values, a[m].values) for m in a}

    scores = evaluate(valid)
    winner = min(scores, key=lambda m: scores[m]["mae"])
    errors = (valid[winner] - y.loc[valid.index]).abs()
    width = int(np.quantile(errors, 0.9, method="higher"))
    future, models = predict(x, y, n, True)
    if save:
        joblib.dump(
            dict(
                winner=winner,
                models=models,
                history=series.tail(35),
                holidays=holidays,
                interval=width,
            ),
            f"models/{name}.joblib",
            compress=3,
        )
    importance = sorted(
        zip(x.columns, models["Random forest"].feature_importances_),
        key=lambda item: -item[1],
    )
    return dict(
        winner=winner,
        validation=scores,
        test=evaluate(test),
        importance=[(k, round(v * 100, 2)) for k, v in importance],
        backtest=[
            dict(
                date=str(d.date()),
                actual=int(y[d]),
                predicted=int(v),
                error=int(v - y[d]),
            )
            for d, v in test[winner].items()
        ],
        forecast=[
            dict(
                date=str(d.date()),
                predicted=int(v),
                low=max(0, int(v - width)),
                high=int(v + width),
            )
            for d, v in future[winner].items()
        ],
        validationStart=str(valid.index[0].date()),
        coverage=round(
            float(((test[winner] - y.loc[test.index]).abs() <= width).mean() * 100), 1
        ),
    )
