"""Refresh facts atomically, retaining status history. The DB also serves the byte-identical web bundles."""

import gzip
import json
from pathlib import Path

from backend.db import engine


def load():
    folder = Path("data/analytical")
    blobs = {k: (folder / (k + ".json.gz")).read_bytes() for k in ("pulse", "stations")}
    d, s = [json.loads(gzip.decompress(b)) for b in blobs.values()]
    days = [a["date"] for a in d["history"]]
    stops = {a["id"]: a for a in d["stops"]}
    c = d["cycles"]
    with engine().begin() as conn:
        with conn.connection.cursor() as cur:
            cur.execute(Path("sql/001_schema.sql").read_text())
            cur.execute(
                "TRUNCATE dim_date,dim_station,dim_dock,fact_demand,fact_cycle_day,fact_footfall,fact_dock_hour,fact_top_od,fact_forecast,snapshots"
            )

            def copy(table, rows, cols=""):
                with cur.copy(f"COPY {table}{cols} FROM STDIN") as handle:
                    for row in rows:
                        handle.write_row(row)

            copy(
                "dim_date",
                ((day, d["holidays"].get(day)) for day in days),
                "(day,holiday)",
            )
            copy(
                "fact_demand", ((a["date"], a["tube"], a["bus"]) for a in d["history"])
            )
            copy(
                "dim_station",
                (
                    (
                        a["name"],
                        a.get("id"),
                        a.get("borough"),
                        a.get("lines"),
                        stops.get(a.get("id"), {}).get("lat"),
                        stops.get(a.get("id"), {}).get("lon"),
                    )
                    for a in s
                ),
            )
            copy(
                "fact_footfall",
                (
                    (a["name"], day, i, j)
                    for a in s
                    for day, i, j in zip(days, a["entries"], a["exits"], strict=True)
                    if i >= 0 and j >= 0
                ),
            )
            copy(
                "dim_dock",
                (
                    [
                        a.get(k)
                        for k in [
                            "id",
                            "name",
                            "borough",
                            "lat",
                            "lon",
                            "capacity",
                            "starts",
                            "returns",
                            "outbound",
                            "inbound",
                            "rank",
                        ]
                    ]
                    for a in c["docks"]
                ),
            )
            copy(
                "fact_dock_hour",
                (
                    (a["id"], w, h, v)
                    for a in c["docks"]
                    for w, row in enumerate(a["hours"], 1)
                    for h, v in enumerate(row)
                ),
            )
            copy(
                "fact_cycle_day",
                (
                    (a["date"], a["count"], a["rain"], a["temperature"])
                    for a in c["days"]
                ),
            )
            copy(
                "fact_top_od",
                ((a["origin"], a["destination"], a["rides"]) for a in c["routes"]),
            )
            copy(
                "fact_forecast",
                (
                    (name, a["date"], a["predicted"], a["low"], a["high"], f["winner"])
                    for name, f in d["forecasts"].items()
                    for a in f["forecast"]
                ),
            )
            cur.executemany(
                "INSERT INTO status_log VALUES (%s,%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING",
                [
                    (
                        d["collected"],
                        a["line"],
                        a["mode"],
                        a["status"],
                        a["reason"],
                        a["code"],
                    )
                    for a in d["lines"]
                ],
            )
            copy("snapshots", blobs.items())
            cur.execute("REFRESH MATERIALIZED VIEW monthly_station")
            cur.execute("ANALYZE fact_footfall")
            cur.execute("select count(*) from fact_footfall")
            assert cur.fetchone()[0] == d["quality"][1]["accepted"]
    print("Loaded", len(days), "dates and", len(s), "stations")


if __name__ == "__main__":
    load()
