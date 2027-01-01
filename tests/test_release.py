import json
from pathlib import Path
from types import SimpleNamespace
from zipfile import ZipFile

import duckdb
import numpy as np
import pandas as pd
import pytest
from openpyxl import load_workbook

import analytics
import etl
import fetch
import forecast
import reports
import warehouse


@pytest.fixture(scope="session")
def d():
    return warehouse.bundle()


def test_manifest(d):
    records = json.loads(Path("docs/sources.json").read_text())
    assert d["quality"]["files"] == len(records)
    for r in records.values():
        assert r["url"].startswith("https://") and len(r["sha256"]) == 64
        file = fetch.RAW / r["file"]
        if file.is_file():
            assert fetch.hashlib.sha256(file.read_bytes()).hexdigest() == r["sha256"]


def test_revision(monkeypatch, tmp_path):
    monkeypatch.setattr(fetch, "RAW", tmp_path)
    monkeypatch.setattr(
        fetch, "discover", lambda: {"a": {"url": "https://example.invalid/a.xls"}}
    )
    for data in [b"abc", b"revision"]:
        monkeypatch.setattr(
            fetch, "get", lambda u, data=data: SimpleNamespace(content=data, headers={})
        )
        fetch.run(True)
    assert len(list(tmp_path.glob("*.xls"))) == 2
    assert json.loads((tmp_path / "index.json").read_text())["a"]["previous"]
    monkeypatch.setattr(fetch, "get", lambda u: 1 / 0)
    with pytest.raises(RuntimeError):
        fetch.run(True)


@pytest.mark.parametrize("last", [25, 27])
def test_schema_and_suppression(last):
    raw = pd.DataFrame("", index=range(3), columns=range(last + 1))
    raw.loc[0, [1, 7, last - 2, last]] = [
        "Code",
        "Total visits",
        "Total emergency admissions",
        "12 hours",
    ]
    raw.loc[1, 3] = "England"
    raw.loc[2, [1, 2, 3, 7, 8, last - 2]] = [
        "r0a",
        "NHS England London",
        "Trust A",
        120,
        "*",
        20,
    ]
    x, _, _ = etl.parse(raw, "ae", "2025-01")
    assert (
        x.code.iloc[0] == "R0A"
        and x.admit.iloc[0] == 20
        and x.w1.isna().all()
        and x.region.iloc[0] == "London"
    )


def test_duplicates(d):
    x = pd.DataFrame([d["ae"][0]] * 2)
    valid, invalid, dupes = etl.validate(x, "ae")
    assert len(valid) == len(invalid) == dupes == 1


def test_controls(d):
    ae = pd.DataFrame(d["ae"])
    assert not ae.duplicated(["code", "period"]).any()
    for k in ["performance", "coverage", "pressure"]:
        assert ae[k].dropna().between(0, 100).all()
    assert set(ae.code) == {p["code"] for p in d["providers"]}
    assert {s["code"] for s in d["sites"]} <= set(ae.code)
    national = pd.DataFrame(d["england"]).set_index("period")
    for k in ["within4", "over4", "attend", "admit", "dta4", "dta12"]:
        np.testing.assert_allclose(ae.groupby("period")[k].sum(), national[k])
    region = pd.DataFrame(d["regions"])
    np.testing.assert_allclose(
        region.groupby("period").attend.sum(),
        national.loc[region.period.min() :, "attend"],
    )
    np.testing.assert_allclose(
        100 * region.within4 / (region.within4 + region.over4),
        region.performance,
        atol=0.00001,
    )
    assert not (pd.DataFrame(d["beds"]).duplicated(["code", "period"])).any()
    assert len(d["quarterly"]) == len(d["bed_totals"])
    assert all(0 <= r["occupancy"] <= 100 for r in d["quarterly"])
    assert all(
        r["over60"] <= r["over30"] <= r["known"]
        and r["known"] + r["unknown"] == r["handovers"]
        for r in d["daily"]
    )


def test_gap_and_code_change(d):
    x = pd.DataFrame(
        [
            {**d["ae"][0], "period": p, "code": c, "admit": 0, "within4": 0, "over4": 0}
            for c, p in [("OLD", "2024-02"), ("NEW", "2025-02"), ("NEW", "2026-03")]
        ]
    )
    a = analytics.enrich(x)
    assert a[["delay_rate", "performance", "growth", "pressure"]].isna().all().all()
    with pytest.raises(ValueError):
        analytics.pressure(a, (0, 0, 0))


def test_dates_and_training(d):
    n = pd.DataFrame(d["england"])
    s = pd.Series(n.attend.values, index=pd.to_datetime(n.period))
    for invalid in [s.iloc[:20], s.drop(s.index[42])]:
        with pytest.raises(ValueError):
            forecast.fit(invalid)
    assert not forecast.baseline(s.iloc[:24], "England", "Attendances")
    pred, _, x = forecast.fit(s.iloc[:-12])
    assert pred.index.equals(s.index[-12:]) and pred.shape == (12, 8)
    assert x[-1, 5] == s.iloc[-14] and x[-1, 6] == s.iloc[-25]
    np.testing.assert_allclose(pred["Seasonal naive"], s.iloc[-24:-12])


def test_models(d):
    for r in d["models"]["models"].values():
        assert r["winner"] == min(
            r["validation"], key=lambda key: r["validation"][key]["mae"]
        )
        assert r["validationStart"] < r["testStart"] == r["backtest"][0]["period"]
        assert np.isclose(
            sum(v["contribution"] for v in r["shap"]) + r["expected"],
            r["xgb"],
            rtol=1e-5,
        )
        assert (
            abs(
                np.mean([abs(o["actual"] - o["prediction"]) for o in r["backtest"]])
                - r["test"][r["winner"]]["mae"]
            )
            < 0.001
        )
    for r in d["forecast"]:
        assert 0 <= r["low"] <= r["estimate"] <= r["high"]
        if r["metric"] in ("Performance", "Acute occupancy"):
            assert r["high"] <= 100


def test_flags(d):
    assert all(abs(o["z"]) >= 3.5 for o in d["anomalies"])
    a = pd.DataFrame(d["england"])
    a.loc[a.index[-1], "attend"] = a.attend.max() * 4
    last = analytics.detect(a)
    assert (
        (last.metric == "attend")
        & (last.period == a.period.max())
        & (last.severity == "High")
    ).any()


@pytest.mark.parametrize("change", [-90, 10, 200])
def test_optimisation(d, change):
    p = pd.DataFrame(d["plan"])
    y = analytics.simulate(p, change=change)
    assert y.allocated.sum() <= 1500.0001 and y.allocated.between(0, 1500).all()
    np.testing.assert_allclose(y.gap, y.remaining + y.allocated)
    assert y.remaining.sum() <= y.equal_remaining.sum() + 0.001
    assert (y.p90_gap >= 0).all()
    if change == 10:
        np.testing.assert_allclose(
            y.allocated, [r["allocated"] for r in d["example"]], atol=0.001
        )
    with pytest.raises(ValueError):
        analytics.simulate(p, change=100, budget=0, minimum=10)
    with pytest.raises(ValueError):
        analytics.simulate(p, target=0)


def test_local_idempotence(tmp_path, d):
    path = tmp_path / "test.duckdb"
    warehouse.local(path)
    warehouse.local(path)
    with duckdb.connect(str(path)) as db:
        assert db.execute("select count(*) from ae").fetchone()[0] == len(d["ae"])
        assert (
            db.execute("select sum(attend) from ae").fetchone()
            == db.execute("select sum(attend) from england").fetchone()
        )


def test_report(tmp_path, d):
    reports.build("R0A", tmp_path)
    assert (tmp_path / "management.pdf").read_bytes().startswith(b"%PDF")
    with ZipFile("web/reports/bi-tables.zip") as z:
        assert len(pd.read_parquet(z.open("ae.parquet"))) == len(d["ae"])
    for path in [tmp_path, Path("web/reports")]:
        x = load_workbook(path / "management.xlsx")
        assert len(x["Briefing"]._charts) == 2 and x["Activity"].max_row > 5
        assert not any(c.data_type in ("e", "f") for sh in x for row in sh for c in row)
    assert (
        x["Activity"].cell(x["Activity"].max_row, 2).value == d["england"][-1]["attend"]
    )


def test_bi_metadata():
    model = json.loads(Path("powerbi/model.bim").read_text())["model"]
    tables = {t["name"]: {c["name"] for c in t["columns"]} for t in model["tables"]}
    measures = [m["name"] for t in model["tables"] for m in t.get("measures", [])]
    assert len(set(measures)) == len(measures) >= 30
    for link in model["relationships"]:
        for side in ["from", "to"]:
            assert link[side + "Column"] in tables[link[side + "Table"]]
    for t in model["tables"]:
        assert (
            Path("powerbi/queries") / (t["name"] + ".pq")
        ).read_text().splitlines() == t["partitions"][0]["source"]["expression"]
    assert len(json.loads(Path("powerbi/theme.json").read_text())["dataColors"]) >= 4
