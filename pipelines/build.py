"""Build immutable, portable summaries shared by PostgreSQL and Pages."""

import gzip
import json
import re
from collections import defaultdict
from datetime import UTC, datetime

import networkx as nx
import numpy as np
import pandas as pd
from shapely.geometry import Point, shape

from pipelines.forecast import train
from pipelines.ingest import cache, out, raw


def read(name):
    return json.loads((raw / name).read_bytes())


def normal(s):
    s = re.sub(
        r" (Underground|Rail|DLR|Elizabeth Line) Station$| (DLR|LU|EL|LO)$",
        "",
        s,
        flags=re.IGNORECASE,
    )
    return re.sub("[^a-z0-9]", "", s.lower().replace("&", "and"))


def geography():
    boroughs = {
        x["properties"]["LAD13NM"]: shape(x["geometry"])
        for x in read("geo2")["features"]
        if x["properties"]["LAD13CD"].startswith("E09")
    }
    assert len(boroughs) == 33

    def coords(s):
        x, y = s["lon"], s["lat"]
        if not (-2 < x < 2 and 50 < y < 53):
            raise ValueError(s["id"])
        p = Point(x, y)
        return dict(
            lat=round(y, 6),
            lon=round(x, 6),
            borough=next((k for k, v in boroughs.items() if v.covers(p)), "Unassigned"),
        )

    stops = []
    for kind in ["tube", "rail", "dlr", "bus"]:
        for s in read(kind)["stopPoints"]:
            if s["stopType"] not in [
                "NaptanRailStation",
                "NaptanMetroStation",
                "NaptanPublicBusCoachTram",
                "NaptanBusCoachStation",
            ]:
                continue
            stops.append(
                dict(
                    id=s["id"],
                    name=s["commonName"],
                    mode=kind.title(),
                    lines=[line["name"] for line in s["lines"]],
                    **coords(s),
                )
            )
    bikes = {}
    for b in read("bike"):
        p = {a["key"]: a["value"] for a in b["additionalProperties"]}
        if p.get("TerminalName", "").isdigit():
            bikes[int(p["TerminalName"])] = dict(
                capacity=int(p["NbDocks"]), **coords(b)
            )
    return stops, bikes


def anomalies(series, label, minimum=1):
    past = pd.concat([series.shift(7 * n) for n in range(1, 9)], axis=1)
    expected = past.mean(axis=1)
    z = (series - expected) / past.std(axis=1).clip(lower=minimum)
    return [
        dict(
            date=str(t.date()),
            name=label,
            actual=int(series[t]),
            expected=round(expected[t]),
            z=round(z[t], 2),
            severity="High" if abs(z[t]) >= 5 else "Review",
        )
        for t in series.index[(z.abs() >= 3) & (past.count(axis=1) == 8)]
    ]


def hourly(dates):
    return (
        pd.crosstab(dates.dt.dayofweek, dates.dt.hour)
        .reindex(index=range(7), columns=range(24), fill_value=0)
        .values.tolist()
    )


def write(kind, obj):
    text = json.dumps(obj, separators=(",", ":"), allow_nan=False)
    (out / (kind + ".json.gz")).write_bytes(gzip.compress(text.encode(), mtime=0))


def build():
    q = json.loads((cache / "quality.json").read_text())
    daily = pd.read_parquet(cache / "Journeys.parquet").set_index("date")
    daily["total"] = daily.tube + daily.bus
    taps = pd.read_parquet(cache / "StationFootfall.parquet")
    rides = pd.read_parquet(cache / "rides.parquet")
    names = json.loads((cache / "names.json").read_text())
    holidays = {
        x["date"]: x["title"] for x in read("holiday")["england-and-wales"]["events"]
    }
    weather = pd.DataFrame(read("weather")["daily"]).set_index("time")
    days = rides.groupby(rides.start.dt.normalize()).size()
    assert len(days) == 182
    forecasts = {}
    alerts = []
    for k, y in [
        ("Combined", daily.total),
        ("Tube", daily.tube),
        ("Bus", daily.bus),
        ("Cycles", days),
    ]:
        f = train(y, pd.to_datetime(list(holidays)), k)
        print(k, f["winner"], f["test"], flush=True)
        forecasts[k] = f
        alerts.extend(anomalies(y, k, 100 if k == "Cycles" else 20000))
    stops, bikes = geography()
    stations = []
    stationByName = defaultdict(list)
    for s in stops:
        if s["mode"] != "Bus":
            stationByName[normal(s["name"])].append(s)
    for name, group in taps.groupby("station"):
        a = group.set_index("date").reindex(daily.index)
        options = stationByName[normal(name)]
        if len(options) > 1:
            mode = (
                "Dlr"
                if name.endswith("DLR")
                else "Rail"
                if name.endswith(("LO", "EL"))
                else "Tube"
            )
            options = [s for s in options if s["mode"] == mode]
        info = {}
        if len(options) == 1 and "station" not in options[0]:
            stop = options[0]
            stop["station"] = name
            info = dict(borough=stop["borough"], lines=stop["lines"], id=stop["id"])
        last = a.entries.tail(84)
        if last.mean() > 5000:
            alerts.extend(anomalies(a.entries, name, 800)[-4:])
        stations.append(
            dict(
                name=name,
                **info,
                entries=a.entries.fillna(-1).astype(int).tolist(),
                exits=a.exits.fillna(-1).astype(int).tolist(),
            )
        )
    print("mapped", sum("id" in s for s in stations), flush=True)
    # 07:00–10:00, last four non-holiday Mondays before June 1st
    mondays = [
        t for t in days.index if t.weekday() == 0 and str(t.date()) not in holidays
    ][-4:]

    def rush(col, key):
        t = rides[col]
        return rides.loc[
            t.dt.normalize().isin(mondays) & t.dt.hour.between(7, 9), key
        ].value_counts() / len(mondays)

    dep, arr = rush("start", "origin"), rush("end", "destination")
    dest = rides.destination.value_counts()
    origins = rides.origin.value_counts()
    matrix = (
        rides.groupby(["origin", "destination"]).size().sort_values(ascending=False)
    )
    graph = nx.DiGraph()
    graph.add_weighted_edges_from(
        (int(a), int(b), int(n)) for (a, b), n in matrix.items() if a != b
    )
    pagerank = nx.pagerank(graph)
    routes = [
        dict(origin=int(a), destination=int(b), rides=int(n))
        for (a, b), n in matrix.iloc[:2000].items()
    ]
    docks = []
    h = (
        rides.groupby(["origin", rides.start.dt.dayofweek, rides.start.dt.hour])
        .size()
        .unstack([1, 2], fill_value=0)
        .reindex(
            columns=pd.MultiIndex.from_product([range(7), range(24)]), fill_value=0
        )
    )
    for i in origins.index.union(dest.index):
        docks.append(
            dict(
                id=int(i),
                name=names[str(i)],
                mode="Cycle",
                starts=int(origins.get(i, 0)),
                returns=int(dest.get(i, 0)),
                outbound=round(float(dep.get(i, 0)), 2),
                inbound=round(float(arr.get(i, 0)), 2),
                links=graph.out_degree(int(i)) if i in graph else 0,
                rank=round(pagerank.get(int(i), 0) * 100, 4),
                hours=h.loc[i].values.reshape((7, 24)).tolist()
                if i in h.index
                else [[0] * 24] * 7,
                **bikes.get(i, {}),
            )
        )
    docks.sort(key=lambda d: -d["starts"])
    bin_counts = np.histogram(
        rides.minutes, bins=[0, 5, 10, 15, 20, 30, 45, 60, 120, np.inf]
    )[0]
    sessions = [
        dict(
            date=str(d.date()),
            count=int(n),
            rain=weather.loc[str(d.date()), "precipitation_sum"],
            temperature=weather.loc[str(d.date()), "temperature_2m_mean"],
            hours=hour,
        )
        for (d, n), hour in zip(
            days.items(),
            pd.crosstab(
                rides.start.dt.normalize(), rides.start.dt.hour
            ).values.tolist(),
            strict=True,
        )
    ]
    cycles = dict(
        days=sessions,
        hours=hourly(rides.start),
        minutes=round(rides.minutes.mean(), 2),
        median=round(rides.minutes.median(), 2),
        durations=bin_counts.tolist(),
        routes=routes,
        docks=docks,
        mondays=[str(d.date()) for d in mondays],
        pairs=len(matrix),
    )
    lines = [
        dict(
            line=line["name"],
            mode=line["modeName"],
            status=s["statusSeverityDescription"],
            reason=s.get("reason", ""),
            code=s["statusSeverity"],
        )
        for line in read("line")
        for s in line["lineStatuses"]
    ]
    data = dict(
        history=[
            dict(
                date=str(d.date()), tube=int(v.tube), bus=int(v.bus), total=int(v.total)
            )
            for d, v in daily.iterrows()
        ],
        holidays=holidays,
        forecasts=forecasts,
        alerts=sorted(alerts, key=lambda a: a["date"], reverse=True),
        cycles=cycles,
        stops=stops,
        lines=lines,
        quality=q,
        collected=datetime.fromtimestamp(
            (raw / "line").stat().st_mtime, UTC
        ).isoformat(),
        built=datetime.now(UTC).isoformat(),
    )
    write("pulse", data)
    write("stations", stations)
    print(
        len(alerts),
        len(stops),
        len(docks),
        len(routes),
        days.sum(),
        cycles["minutes"],
        len([d for d in docks if "lat" in d]),
    )


if __name__ == "__main__":
    build()
