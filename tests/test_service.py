import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.db import query
from backend.main import app

pytestmark = pytest.mark.skipif(
    not os.getenv("DATABASE_URL"), reason="Integration tests need a loaded DB"
)
client = TestClient(app)


def test_queries():
    sql = Path("sql/analytics.sql").read_text().strip().split(";")[:-1]
    assert len(sql) >= 25
    for statement in sql:
        assert query(statement)
    assert (
        query("SELECT sum(hires) n FROM fact_dock_hour")[0]["n"]
        == query("SELECT sum(hires) n FROM fact_cycle_day")[0]["n"]
    )


@pytest.mark.parametrize(
    "endpoint",
    [
        "health",
        "overview",
        "demand",
        "stations",
        "geography",
        "peaks",
        "forecasts",
        "cycles/forecast",
        "cycles",
        "network",
        "disruptions",
        "anomalies",
        "quality",
        "models",
        "openapi.json",
    ],
)
def test_read(endpoint):
    r = client.get("/" + endpoint)
    assert r.status_code == 200 and r.json()


def test_issues():
    for url in [
        "/forecasts?series=x",
        "/stations?offset=-1",
        "/demand?start=2026-01-02&end=2026-01-01",
        "/reports/pg_user",
    ]:
        assert client.get(url).status_code == 422
    assert client.get("/stations/x-not-a-station").status_code == 404
    assert client.get("/demand?start=2080-01-01").json() == []
    assert client.post("/redistribution", json={"fill": 200}).status_code == 422


def test_reports():
    assert "journeys" in client.get("/reports/v_daily").text.splitlines()[0]
    assert client.get("/reports/fact_forecast?fmt=parquet").content.startswith(b"PAR1")
    assert (
        client.get("/bundle/pulse").content
        == Path("data/analytical/pulse.json.gz").read_bytes()
    )


def test_planning():
    assert client.post("/redistribution", json={}).json()["moves"]
    assert (
        client.post("/scenario", json={"change": 0, "loss": 0}).json()["extraUnits"]
        == 0
    )
