"""Freeze verified HTTP responses for GitHub Pages."""

import argparse
import gzip
from pathlib import Path

import httpx


def export(base):
    folder = Path("frontend/dist/data")
    folder.mkdir(exist_ok=True, parents=True)
    with httpx.Client(base_url=base, timeout=90) as client:
        assert client.get("/health").raise_for_status().json()["ready"]
        for n in ("pulse", "stations"):
            body = client.get("/bundle/" + n).raise_for_status().content
            assert gzip.decompress(body)
            (folder / (n + ".json.gz")).write_bytes(body)
        for t in [
            "v_daily",
            "fact_forecast",
            "fact_cycle_day",
            "dim_dock",
            "fact_top_od",
        ]:
            body = (
                client.get("/reports/" + t + "?fmt=parquet").raise_for_status().content
            )
            assert body.startswith(b"PAR1")
            (folder / (t + ".parquet")).write_bytes(body)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--api", default="http://127.0.0.1:8590")
    export(parser.parse_args().api)
