"""Discover releases and stage immutable, content-addressed copies."""

import calendar
import hashlib
import json
import logging
import re
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path

import requests
from bs4 import BeautifulSoup

RAW = Path("data/raw")
OUT = Path("data/processed")
ROOT = "https://www.england.nhs.uk/statistics/statistical-work-areas/"
AE = ROOT + "ae-waiting-times-and-activity/"
BEDS = ROOT + "bed-availability-and-occupancy/bed-data-overnight/"
DAILY = ROOT + "uec-sitrep/"


def get(url):
    for attempt in range(3):
        try:
            res = requests.get(url, timeout=55)
            res.raise_for_status()
            if not res.content:
                raise ValueError("empty response")
            return res
        except (requests.RequestException, ValueError):
            if attempt == 2:
                raise
            time.sleep(2**attempt)


def links(page):
    doc = BeautifulSoup(get(page).content, "html.parser")
    return list(
        dict.fromkeys(
            (a["href"].strip(), " ".join(a.stripped_strings))
            for a in doc.select("a[href]")
        )
    )


def discover():
    items = {}

    def add(feed, period, url, title):
        key = feed + "_" + period
        if key not in items:
            items[key] = {"feed": feed, "period": period, "url": url, "title": title}

    for link, title in links(AE):
        if (
            "monthly" in link.lower()
            and "time-series" in link.lower()
            and link.endswith(".xls")
        ):
            add("national", "monthly", link, title)
        match = re.search(r"admissions-(20\d\d)-\d\d/$", link)
        if not match or int(match[1]) < 2017:
            continue
        for u, t in links(link):
            m = re.search(r"([a-z]+)\s+(20\d\d)", t, re.IGNORECASE)
            if (
                not m
                or not u.endswith((".xls", ".xlsx"))
                or not re.search(r"monthly.*a.?e", t, re.IGNORECASE)
            ):
                continue
            month = m[1].title()
            if month in calendar.month_name:
                add("ae", f"{m[2]}-{list(calendar.month_name).index(month):02}", u, t)
    for u, t in links(BEDS):
        m = re.search(r"Quarter\s*(\d)\D+(20\d\d)", t, re.IGNORECASE)
        if m and int(m[2]) >= 2017 and u.endswith((".xlsx", ".xls")):
            q = int(m[1])
            add("beds", f"{int(m[2]) + (q == 4)}-{[0, 6, 9, 12, 3][q]:02}", u, t)
    pages = [
        u
        for u, t in links(DAILY)
        if re.search(r"daily-situation-reports-20\d\d-\d\d/?$", u)
    ]
    for u, t in links(max(pages)):
        if u.endswith(".xlsx") and "ambulance" in u.lower():
            add("ambulance", "daily", u, t)
        if u.endswith(".xlsx") and "uec-daily" in u.lower():
            add("sitrep", "daily", u, t)
    add(
        "boundary",
        "2024-01",
        "https://services1.arcgis.com/ESMARspQHYMw9BZ9/arcgis/rest/services/NHS_England_Regions_January_2024_EN_BGC/FeatureServer/0/query?where=1%3D1&outFields=*&outSR=4326&maxAllowableOffset=0.005&f=geojson",
        "ONS NHS England Regions January 2024",
    )
    add(
        "sites",
        "directory",
        "https://assets.nhs.uk/data/foi/Hospital.csv",
        "NHS.UK hospital directory",
    )
    return items


def run(refresh=False):
    for d in [RAW, OUT]:
        d.mkdir(exist_ok=True, parents=True)
    manifest = RAW / "index.json"
    old = json.loads(manifest.read_text()) if manifest.exists() else {}
    items = discover()

    def save(item):
        k, v = item
        prev = old.get(k, {})
        path = RAW / prev.get("file", "missing")
        if (
            not refresh
            and v["url"] == prev.get("url")
            and path.is_file()
            and hashlib.sha256(path.read_bytes()).hexdigest() == prev["sha256"]
        ):
            return prev
        response = get(v["url"])
        content = response.content
        if content.lstrip().startswith(b"<"):
            raise ValueError(v["url"])
        sha = hashlib.sha256(content).hexdigest()
        name = k + "_" + sha[:12] + (Path(v["url"]).suffix or ".json")
        (RAW / name).write_bytes(content)
        return dict(
            **v,
            sha256=sha,
            file=name,
            retrieved=datetime.now(UTC).isoformat(),
            modified=response.headers.get("Last-Modified"),
            previous=prev.get("sha256")
            if prev.get("sha256") != sha
            else prev.get("previous"),
        )

    failed = []
    with ThreadPoolExecutor(4) as pool:
        futures = {k: pool.submit(save, (k, v)) for k, v in items.items()}
        for k, f in futures.items():
            try:
                old[k] = f.result()
            except Exception:
                failed.append(k)
                logging.getLogger(__name__).exception("Download failed for %s", k)
            manifest.write_text(json.dumps(old, indent=2))
    print(
        json.dumps(
            {
                "discovered": len(items),
                "available": len(old),
                "failed": failed,
            }
        )
    )
    if failed or not items:
        raise RuntimeError("Incomplete release. Inspect errors and rerun.")


if __name__ == "__main__":
    import sys

    run("--refresh" in sys.argv)
