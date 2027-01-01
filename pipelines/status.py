"""Append an observed line status snapshot to the local warehouse."""

import json
from datetime import UTC, datetime

from backend.db import engine
from pipelines.ingest import download, raw


def collect():
    download("line", refresh=True)
    observed = datetime.now(UTC)
    rows = [
        (
            observed,
            line["name"],
            line["modeName"],
            status["statusSeverityDescription"],
            status.get("reason", ""),
            status["statusSeverity"],
        )
        for line in json.loads((raw / "line").read_bytes())
        for status in line["lineStatuses"]
    ]
    if not rows:
        raise ValueError("No line statuses")
    with engine().begin() as con:
        with con.connection.cursor() as cursor:
            cursor.executemany(
                "INSERT INTO status_log VALUES (%s,%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING",
                rows,
            )
    print(json.dumps({"observed": observed.isoformat(), "rows": len(rows)}))


if __name__ == "__main__":
    collect()
