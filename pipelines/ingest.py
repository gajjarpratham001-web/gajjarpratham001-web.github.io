"""Download only missing files. Refresh mutable inputs with --refresh."""

import argparse
import json
import logging
import time
from pathlib import Path
from urllib.parse import quote

import httpx
import pandas as pd

raw = Path("data/raw")
cache = Path("data/processed")
out = Path("data/analytical")
for folder in raw, cache, out, Path("models"):
    folder.mkdir(exist_ok=True, parents=True)
sources = {
    "holiday": "https://www.gov.uk/bank-holidays.json",
    "weather": "https://archive-api.open-meteo.com/v1/archive?latitude=51.5074&longitude=-0.1278&start_date=2025-12-01&end_date=2026-05-31&daily=temperature_2m_mean,precipitation_sum&timezone=Europe%2FLondon",
    "geo2": "https://raw.githubusercontent.com/martinjc/UK-GeoJSON/master/json/administrative/eng/lad.json",
    **{
        name: "https://api.tfl.gov.uk/" + path
        for name, path in dict(
            bike="BikePoint",
            line="Line/Mode/tube,dlr,overground,elizabeth-line/Status",
            tube="StopPoint/Mode/tube",
            rail="StopPoint/Mode/overground,elizabeth-line",
            dlr="StopPoint/Mode/dlr",
            bus="StopPoint/Mode/bus?page=1",
        ).items()
    },
}
for kind in ["Journeys", "StationFootfall"]:
    for year in ["2023", "2024", "2025_2026"]:
        fname = f"{kind}_{year}.csv"
        sources[fname] = "https://crowding.data.tfl.gov.uk/Network%20Demand/" + quote(
            fname.replace(".csv", " .csv") if "_" in year else fname
        )
trips = """433JourneyDataExtract01Dec2025-15Dec2025.csv
434JourneyDataExtract16Dec2025-31Dec2025.csv
435JourneyDataExtract01Jan2026-15Jan2026.csv
436JourneyDataExtract16Jan2026-31Jan2026.csv
437JourneyDataExtract01Feb2026-14Feb2026.csv
438JourneyDataExtract15Feb2026-28Feb2026.csv
439JourneyDataExtract01Mar2026-15Mar2026.csv
440JourneyDataExtract15Mar2026-31Mar2026.csv
441JourneyDataExtract01Apr2026-15Apr2026.csv
442JourneyDataExtract16Apr2026-30Apr2026.csv
443JourneyDataExtract01May2026-16May2026.csv
444JourneyDataExtract17May2026-31May2026.csv""".splitlines()
for f in trips:
    sources[f] = "https://cycling.data.tfl.gov.uk/usage-stats/" + f


def download(name, refresh=False):
    dest = raw / name
    if dest.exists() and not refresh:
        return
    for n in range(3):
        try:
            with httpx.stream(
                "GET", sources[name], follow_redirects=True, timeout=100
            ) as res:
                res.raise_for_status()
                tmp = raw / (name + ".tmp")
                with tmp.open("wb") as stream:
                    for chunk in res.iter_bytes():
                        stream.write(chunk)
                if name.endswith(".csv"):
                    if not len(pd.read_csv(tmp, nrows=1)):
                        raise ValueError(name)
                elif not json.loads(tmp.read_bytes()):
                    raise ValueError(name)
                tmp.replace(dest)
                logging.info(json.dumps({"source": name, "size": dest.stat().st_size}))
                return
        except (httpx.HTTPError, ValueError):
            if n == 2:
                raise
            time.sleep(2**n)


def clean(frame, keys, valid, source):
    if frame.empty or not set(keys) <= set(frame):
        raise ValueError(source)
    missing = frame.isna().any(axis=1)
    good = frame[valid & ~missing].copy()
    kept = good.drop_duplicates(keys, keep="last")
    return kept, dict(
        source=source,
        rows=len(frame),
        missing=round(missing.mean() * 100, 5),
        duplicates=len(good) - len(kept),
        rejected=len(frame) - len(good),
        accepted=len(kept),
    )


def ingest(refresh=False):
    for name in sources:
        download(
            name,
            refresh
            and (
                name in ["holiday", "line", "bike", "bus", "tube", "dlr", "rail"]
                or "2025_2026" in name
            ),
        )
    quality = []
    for kind, fields, keys in [
        ("Journeys", ["tube", "bus"], ["date"]),
        ("StationFootfall", ["station", "entries", "exits"], ["date", "station"]),
    ]:
        a = pd.concat(
            [pd.read_csv(raw / f) for f in sources if f.startswith(kind)],
            ignore_index=True,
        )
        expected = ["TravelDate", "DayOfWeek"] + (
            ["TubeJourneyCount", "BusJourneyCount"]
            if kind == "Journeys"
            else ["Station", "EntryTapCount", "ExitTapCount"]
        )
        if list(a) != expected:
            raise ValueError(f"Schema changed: {kind}")
        a.columns = ["date", "weekday", *fields]
        a.date = pd.to_datetime(a.date, format="%Y%m%d", errors="coerce")
        a, q = clean(a, keys, (a[fields[-2:]] >= 0).all(axis=1), kind)
        quality.append(q)
        a.sort_values(keys).drop(columns="weekday").to_parquet(
            cache / (kind + ".parquet"), index=False
        )
    parts = []
    names = {}
    for file in trips:
        p = cache / (file + ".parquet")
        if not p.exists() or p.stat().st_mtime < (raw / file).stat().st_mtime:
            fields = [
                "Number",
                "Start date",
                "End date",
                "Start station number",
                "End station number",
                "Total duration (ms)",
                "Start station",
                "End station",
            ]
            a = pd.read_csv(raw / file, usecols=fields, encoding_errors="replace")[
                fields
            ]
            a.columns = [
                "id",
                "start",
                "end",
                "origin",
                "destination",
                "minutes",
                "oname",
                "dname",
            ]
            for c in ["start", "end"]:
                a[c] = pd.to_datetime(a[c], format="%Y-%m-%d %H:%M", errors="coerce")
            for c in ["id", "origin", "destination", "minutes"]:
                a[c] = pd.to_numeric(a[c], errors="coerce")
            a.minutes = a.minutes / 60000
            a.to_parquet(p, index=False)
        a = pd.read_parquet(p)
        for c, k in [("origin", "oname"), ("destination", "dname")]:
            names.update(
                dict(
                    zip(
                        *a[[c, k]].dropna().drop_duplicates(c).astype({c: int}).values.T
                    )
                )
            )
        parts.append(a.drop(columns=["oname", "dname"]))
    a = pd.concat(parts, ignore_index=True)
    a, q = clean(
        a,
        ["id"],
        (a.start < "2026-06-01")
        & (a.start >= "2025-12-01")
        & (a.minutes > 0)
        & (a.end >= a.start)
        & (a.origin > 0)
        & (a.destination > 0),
        "Cycle hires",
    )
    q["over24h"] = int((a.minutes > 1440).sum())
    quality.append(q)
    a[["id", "origin", "destination"]] = a[["id", "origin", "destination"]].astype(int)
    a.to_parquet(cache / "rides.parquet", index=False)
    (cache / "names.json").write_text(json.dumps(names))
    (cache / "quality.json").write_text(json.dumps(quality))
    print(quality)
    print(a.start.min(), a.start.max(), a.groupby(a.start.dt.date).size().nsmallest(8))


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    parser = argparse.ArgumentParser()
    parser.add_argument("--refresh", action="store_true")
    ingest(parser.parse_args().refresh)
