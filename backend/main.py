import csv
import gzip
import io
import json
import logging
import time
from datetime import date
from typing import Literal

from fastapi import FastAPI, HTTPException, Query, Response
from pydantic import BaseModel, Field
from sqlalchemy.exc import SQLAlchemyError

from backend.db import query
from backend.planning import allocate, simulate

app = FastAPI(
    title="LondonPulse",
    version="1.0",
    description="TfL historical observations and planning scenarios. Dates are local travel days.",
)


@app.middleware("http")
async def log(request, call_next):
    start = time.monotonic()
    response = await call_next(request)
    logging.getLogger("uvicorn.error").info(
        json.dumps(
            dict(
                path=request.url.path,
                status=response.status_code,
                ms=round(1000 * (time.monotonic() - start)),
            )
        )
    )
    return response


@app.exception_handler(SQLAlchemyError)
async def unavailable(request, exc):
    logging.exception("Database unavailable")
    return Response(
        '{"detail":"Database unavailable"}', 503, media_type="application/json"
    )


def blob(name="pulse"):
    rows = query("SELECT payload FROM snapshots WHERE name=:n", n=name)
    if not rows:
        raise HTTPException(503, "Run pipelines.load first")
    return bytes(rows[0]["payload"])


def summary():
    return json.loads(gzip.decompress(blob()))


@app.get("/health")
def health():
    return {"ready": query("SELECT count(*) AS n FROM snapshots")[0]["n"] == 2}


@app.get("/bundle/{name}")
def bundle(name: Literal["stations", "pulse"]):
    """Compressed API export used by React and GitHub Pages."""
    return Response(
        blob(name),
        media_type="application/gzip",
        headers={"Cache-Control": "public,max-age=300"},
    )


@app.get("/overview")
def overview():
    return query(
        "SELECT min(day) first_day,max(day) last_day,sum(journeys) total,avg(journeys) daily FROM v_daily"
    )[0]


@app.get("/demand")
def demand(
    start: date | None = None,
    end: date | None = None,
    offset: int = Query(0, ge=0),
    limit: int = Query(365, ge=1, le=2000),
):
    if start and end and start > end:
        raise HTTPException(422, "Reversed dates")
    return query(
        "SELECT * FROM v_daily WHERE day BETWEEN :start AND :end ORDER BY day LIMIT :lim OFFSET :off",
        start=start or date.min,
        end=end or date.max,
        lim=limit,
        off=offset,
    )


@app.get("/stations")
def stations(offset: int = Query(0, ge=0), limit: int = Query(100, ge=1, le=500)):
    return query(
        "SELECT * FROM dim_station ORDER BY name LIMIT :n OFFSET :i", n=limit, i=offset
    )


@app.get("/stations/{name}")
def details(name: str):
    rows = query("SELECT * FROM v_station WHERE station=:name ORDER BY day", name=name)
    if not rows:
        raise HTTPException(404, "Unknown station")
    return rows


@app.get("/geography")
def geography():
    return summary()["stops"]


@app.get("/peaks")
def peaks():
    return query(
        "SELECT weekday,hour,sum(hires) hires FROM fact_dock_hour GROUP BY 1,2 ORDER BY 3 DESC"
    )


@app.get("/forecasts")
def forecasts(series: Literal["Combined", "Tube", "Bus", "Cycles"] = "Combined"):
    return query("SELECT * FROM fact_forecast WHERE series=:s ORDER BY day", s=series)


@app.get("/cycles/forecast")
def bike_forecast():
    return forecasts("Cycles")


@app.get("/cycles")
def cycles():
    return summary()["cycles"]["days"]


@app.get("/network")
def network():
    return summary()["cycles"]["routes"]


@app.get("/disruptions")
def disruptions():
    return query("SELECT * FROM status_log ORDER BY observed DESC,line LIMIT 1000")


@app.get("/anomalies")
def anomalies():
    return summary()["alerts"]


@app.get("/quality")
def quality():
    return summary()["quality"]


@app.get("/models")
def models():
    return summary()["forecasts"]


class Plan(BaseModel):
    fill: int = Field(35, ge=0, le=100)
    radius: float = Field(3, ge=0.1, le=10)
    budget: int = Field(100, ge=0, le=500)
    change: int = Field(0, ge=-50, le=100)
    capacity: int = Field(0, ge=0, le=200)


@app.post("/redistribution")
def plan(p: Plan):
    return allocate(summary()["cycles"]["docks"], **p.model_dump())


class Scenario(BaseModel):
    series: Literal["Combined", "Tube", "Bus", "Cycles"] = "Combined"
    change: int = Field(10, ge=-50, le=100)
    loss: int = Field(0, ge=0, le=100)
    unit: int = Field(100, ge=1, le=1000000)


@app.post("/scenario")
def scenario(s: Scenario):
    return simulate(
        sum(x["prediction"] for x in forecasts(s.series)), s.change, s.loss, s.unit
    )


@app.get("/reports/{table}")
def report(
    table: Literal[
        "v_daily",
        "monthly_station",
        "fact_forecast",
        "fact_top_od",
        "dim_dock",
        "fact_cycle_day",
        "fact_dock_hour",
    ],
    fmt: Literal["csv", "parquet"] = "csv",
):
    rows = query(f"SELECT * FROM {table}")
    if not rows:
        raise HTTPException(404, "Empty report")
    if fmt == "csv":
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(rows[0].keys())
        w.writerows(r.values() for r in rows)
        body = buf.getvalue().encode("utf-8-sig")
    else:
        import pandas as pd

        body = pd.DataFrame([dict(r) for r in rows]).to_parquet(index=False)
    return Response(
        body,
        media_type="text/csv" if fmt == "csv" else "application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{table}.{fmt}"'},
    )
