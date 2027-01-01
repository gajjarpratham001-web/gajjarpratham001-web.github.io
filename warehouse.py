"""Load a validated release into DuckDB or SQL Server. Each SQL Server load is transactional."""

import gzip
import json
import os
import re
from pathlib import Path

import duckdb
import pandas as pd
from sqlalchemy import create_engine


def bundle():
    return json.loads(gzip.decompress(Path("web/insight.json.gz").read_bytes()))


def local(path="data/insight.duckdb"):
    Path(path).parent.mkdir(exist_ok=True, parents=True)
    con = duckdb.connect(str(path))
    for k, v in bundle().items():
        if isinstance(v, list):
            con.register("src", pd.DataFrame(v))
            con.execute(f'CREATE OR REPLACE TABLE "{k}" AS SELECT * FROM src')
            con.unregister("src")
    con.execute("CREATE UNIQUE INDEX IF NOT EXISTS ae_key ON ae(code,period)")
    con.close()


def sqlserver():
    db = create_engine(os.environ["DATABASE_URL"])
    d = bundle()

    def day(p):
        return p + "-01"

    def values(k, fields):
        return [tuple(r.get(f) for f in fields.split()) for r in d[k]]

    with db.begin() as cn:
        cur = cn.connection.cursor()

        def put(table, rows):
            assert rows
            params = ",".join(["%s"] * len(rows[0]))
            cur.executemany(
                f"INSERT INTO {table} VALUES ({params})", rows, batch_size=400
            )

        for batch in re.split(r"(?m)^GO\s*$", Path("database/001.sql").read_text()):
            if batch.strip():
                cur.execute(batch)
        periods = sorted(
            {day(v["period"]) for k in ["ae", "beds", "forecast"] for v in d[k]}
        )
        cur.execute("SELECT MonthStart FROM dbo.Period")
        existing = {str(row[0]) for row in cur.fetchall()}
        if set(periods) - existing:
            put("dbo.Period(MonthStart)", [(v,) for v in periods if v not in existing])
        regions = {r["region"] for k in ["ae", "beds"] for r in d[k]}
        cur.execute("SELECT Region FROM dbo.Region")
        new = regions - {row[0] for row in cur.fetchall()}
        if new:
            put("dbo.Region", [(v,) for v in new])
        providers = {}
        for r in sorted(d["beds"] + d["ae"], key=lambda r: r["period"]):
            c = r["code"]
            providers[c] = (
                c,
                r["name"],
                providers.get(c, (0, 0, day(r["period"])))[2],
                day(r["period"]),
            )
        cur.execute("SELECT TOP 0 * INTO #P FROM dbo.Provider")
        put("#P", list(providers.values()))
        cur.execute(
            "UPDATE p SET LatestName=t.LatestName,LastReport=t.LastReport,FirstReport=t.FirstReport FROM dbo.Provider p JOIN #P t ON t.Code=p.Code"
        )
        cur.execute(
            "INSERT dbo.Provider SELECT * FROM #P t WHERE NOT EXISTS(SELECT 1 FROM dbo.Provider p WHERE p.Code=t.Code)"
        )
        cur.execute("SELECT TOP 0 * INTO #AE FROM dbo.AE")
        cur.execute("SELECT TOP 0 * INTO #Department FROM dbo.Department")
        put(
            "#AE",
            [
                (day(p), *rest)
                for p, *rest in values(
                    "ae",
                    "period code region name attend within4 over4 admit via other dta4 dta12 pressure",
                )
            ],
        )
        put(
            "#Department",
            [
                (
                    r["code"],
                    day(r["period"]),
                    j,
                    r["t" + str(j)],
                    r["w" + str(j)],
                    r["o" + str(j)],
                )
                for r in d["ae"]
                for j in (1, 2, 3)
            ],
        )
        for p in sorted({day(r["period"]) for r in d["ae"]}):
            cur.execute("EXEC dbo.RefreshMonth %s", (p,))
        for name in ["Beds", "Outlook", "Backtest", "ExceptionLog", "DailySnapshot"]:
            cur.execute("DELETE FROM dbo." + name)
        put(
            "dbo.Beds",
            [
                (day(p), *rest)
                for p, *rest in values(
                    "beds",
                    "period code region open_all used_all open_acute used_acute open_maternity used_maternity open_mental used_mental open_learning used_learning",
                )
            ],
        )
        put(
            "dbo.Backtest",
            [
                (
                    day(row["period"]),
                    metric,
                    row["actual"],
                    row["prediction"],
                    row["naive"],
                    report["winner"],
                )
                for metric, report in d["models"]["models"].items()
                for row in report["backtest"]
            ],
        )
        put(
            "dbo.Outlook",
            [
                (s, m, day(p), *r)
                for s, m, p, *r in values(
                    "forecast", "scope metric period estimate low high model"
                )
            ],
        )
        put(
            "dbo.ExceptionLog",
            [
                (s, day(p), *r)
                for s, p, *r in values(
                    "anomalies", "code period metric observed expected z severity"
                )
            ],
        )
        put(
            "dbo.DailySnapshot",
            values(
                "daily",
                "day known over60 handovers critical_open critical_used diverts",
            ),
        )
        cur.execute("SELECT Sha256 FROM dbo.ReleaseLog")
        seen = {r[0] for r in cur.fetchall()}
        rows = {
            r["sha256"]: (r["sha256"], r["url"], r["retrieved"], r["period"])
            for r in json.loads(
                Path("docs/sources.json").read_text(encoding="utf-8")
            ).values()
            if r["sha256"] not in seen
        }
        if rows:
            put("dbo.ReleaseLog", list(rows.values()))
        cur.execute(
            "SELECT MonthStart,SUM(Attend),SUM(Admit) FROM dbo.AE GROUP BY MonthStart ORDER BY 1"
        )
        assert [(str(p)[:7], a, b) for p, a, b in cur.fetchall()] == [
            (r["period"], r["attend"], r["admit"]) for r in d["england"]
        ]
        # Exercise every table and view read by the Power Query import definitions.
        model = json.loads(Path("powerbi/model.bim").read_text())["model"]
        for table in model["tables"]:
            query = " ".join(table["partitions"][0]["source"]["expression"])
            view = re.search(r'Item="(\w+)"', query)[1]
            cur.execute(f"SELECT TOP 1 * FROM dbo.[{view}]")
            assert cur.fetchone() is not None
            assert {c["sourceColumn"] for c in table["columns"]} <= {
                col[0] for col in cur.description
            }
        for i, q in enumerate(
            Path("database/analytics.sql").read_text().strip().split(";"), 1
        ):
            if not q.strip():
                continue
            cur.execute(q)
            print("Query", i, len(cur.fetchall()))


if __name__ == "__main__":
    import sys

    sqlserver() if "--sqlserver" in sys.argv else local()
