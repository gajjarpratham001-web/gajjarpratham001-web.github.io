import gzip
import json
from pathlib import Path

import httpx
import numpy as np
import pandas as pd
import pytest

from backend.planning import allocate, simulate
from pipelines import ingest
from pipelines.build import anomalies, normal
from pipelines.forecast import features, score, train

pulse = json.loads(gzip.decompress(Path("data/analytical/pulse.json.gz").read_bytes()))


def test_quality():
    a = pd.DataFrame(dict(id=[1, 1, 2, 3], value=[5, 5, None, -1]))
    clean, report = ingest.clean(a, ["id"], a.value > 0, "fixture")
    assert (
        len(clean) == 1
        and report["duplicates"] == 1
        and report["missing"] == 25
        and report["rejected"] == 2
    )


@pytest.mark.parametrize("frame", [pd.DataFrame(), pd.DataFrame({"wrong": [1]})])
def test_bad_input(frame):
    with pytest.raises(ValueError):
        ingest.clean(frame, ["id"], True, "fixture")


@pytest.mark.parametrize("bad", [b"[]", None])
def test_failed_refresh_preserves_previous(monkeypatch, tmp_path, bad):
    monkeypatch.setattr(ingest, "raw", tmp_path)
    monkeypatch.setattr(ingest.time, "sleep", lambda t: None)
    dest = tmp_path / "line"
    dest.write_text("previous")
    from contextlib import contextmanager

    @contextmanager
    def response(*args, **kwargs):
        if not bad:
            raise httpx.ConnectError("offline")
        yield httpx.Response(
            200, content=bad, request=httpx.Request("GET", "https://example.test")
        )

    monkeypatch.setattr(httpx, "stream", response)
    with pytest.raises((ValueError, httpx.ConnectError)):
        ingest.download("line", True)
    assert dest.read_text() == "previous"


def test_no_future_dependency():
    y = pd.Series(range(150), index=pd.date_range("2020-01-01", periods=150))
    x = features(y, [])
    y.iloc[-7:] = 9999
    pd.testing.assert_frame_equal(x.tail(7), features(y, []).tail(7))


def test_training():
    y = pd.Series(
        np.arange(150) % 7 * 10, index=pd.date_range("2020-01-01", periods=150)
    )
    with pytest.raises(ValueError):
        train(y[:90], [], "fixture", False)
    f = train(y, [], "fixture", False)
    assert len(f["forecast"]) == 7 and f["test"][f["winner"]]["mae"] == 0
    assert score([0, 0], [0, 0])["wape"] is None


def test_analysis():
    assert normal("Hammersmith Underground Station") == "hammersmith"
    assert normal("Elephant & Castle") == normal("Elephant and Castle")
    y = pd.Series([10] * 70 + [500], index=pd.date_range("2000-01-01", periods=71))
    assert anomalies(y, "Test")[0]["severity"] == "High"
    assert simulate(100, 10, 20, 10)["extraUnits"] == 3


def test_flow():
    docks = pulse["cycles"]["docks"]
    p = allocate(docks)
    assert p["before"] - p["after"] == sum(m["bikes"] for m in p["moves"])
    assert all(m["metres"] <= 3000 for m in p["moves"])
    assert allocate(docks, fill=0)["moves"] == []
    assert allocate([], budget=0)["moves"] == []


def test_rollups():
    c = pulse["cycles"]
    n = sum(r["count"] for r in c["days"])
    assert (
        n
        == sum(sum(h) for h in c["hours"])
        == sum(b["starts"] for b in c["docks"])
        == sum(c["durations"])
    )
    assert all(
        len(v["forecast"]) == 7 and len(v["backtest"]) == 28
        for v in pulse["forecasts"].values()
    )
