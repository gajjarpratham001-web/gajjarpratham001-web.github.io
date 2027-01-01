"""Adapters for monthly MSitAE, quarterly KH03 and winter daily observations."""

import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd

from fetch import OUT, RAW

regions = {
    "Y56": "London",
    "Y58": "South West",
    "Y59": "South East",
    "Y60": "Midlands",
    "Y61": "East of England",
    "Y62": "North West",
    "Y63": "North East and Yorkshire",
}
fields = [
    "t1",
    "t2",
    "t3",
    "attend",
    "w1",
    "w2",
    "w3",
    "within4",
    "o1",
    "o2",
    "o3",
    "over4",
    "via",
    "other",
    "admit",
    "dta4",
    "dta12",
]
sectors = ["all", "acute", "learning", "maternity", "mental"]


def normal(x):
    return (
        " ".join(str(x).strip().split())
        .replace("NHS England ", "")
        .replace(" Of ", " of ")
        .replace(" And ", " and ")
    )


def numbers(a, cols):
    for c in cols:
        a[c] = pd.to_numeric(a[c], errors="coerce")
    return a


def value(frame, label):
    m = frame.loc[
        frame[1].astype(str).str.strip().str.lower() == label.lower() + ":", 2
    ].dropna()
    return str(m.iloc[0]) if len(m) else None


def parse(frame, feed, period):
    isae = feed == "ae"
    idx = 1 if isae else 4
    target = "code" if isae else "org code"
    h = frame.index[frame[idx].astype(str).str.lower().str.strip().eq(target)][0]
    a = frame.iloc[h + 1 :]
    if isae:
        end = next(
            j
            for j, v in frame.loc[h].items()
            if str(v).strip().lower() == "total emergency admissions"
        )
        indexes = [1, 2, 3, *range(4, 16), *range(end - 2, end + 3)]
        cols = ["code", "region", "name", *fields]
        assert "total" in str(frame.loc[h, 7]).lower() and "12" in str(
            frame.loc[h, end + 2]
        )
    else:
        indexes = [4, 3, 5, *range(6, 11), *range(12, 17)]
        cols = [
            "code",
            "region",
            "name",
            *[k + "_" + s for k in ["open", "used"] for s in sectors],
        ]
        assert "acute" in str(frame.loc[h, 7]).lower()
    a = a[indexes].copy()
    a.columns = cols
    a["code"] = a.code.astype("string").str.upper().str.strip()
    a["region"] = (
        a.region.map(normal)
        if isae
        else a.region.map(lambda v: regions.get(str(v), str(v)))
    )
    a["name"] = a.name.map(normal)
    numbers(a, cols[3:])
    national = a[a.name.str.lower().eq("england")].iloc[0]
    a = a[a.code.str.fullmatch("[A-Z0-9]{3,6}", na=False)].copy()
    a.insert(0, "period", period)
    return a, national, f"{feed}-{len(indexes)}-{indexes[-1]}"


def validate(a, feed):
    bad = (a.select_dtypes("number") < 0).any(axis=1)
    if feed == "ae":
        bad |= a.attend.isna() | (a.within4 + a.over4 > a.attend) | (a.dta12 > a.dta4)
    else:
        for s in sectors:
            bad |= a["used_" + s] > a["open_" + s] + 0.001
    dup = a.duplicated(["period", "code"])
    return a[~(bad | dup)].copy(), a[bad | dup], int(dup.sum())


def save(df, name):
    df.to_parquet(OUT / (name + ".parquet"), index=False)
    print(name, len(df))


def run():
    files = json.loads((RAW / "index.json").read_text())

    def file(k):
        return RAW / files[k]["file"]

    for v in files.values():
        assert hashlib.sha256((RAW / v["file"]).read_bytes()).hexdigest() == v["sha256"]
    quality = []
    control = []
    adapters = {}
    for feed in ["ae", "beds"]:
        parts = []
        totals = []
        for k, v in sorted(files.items()):
            if v["feed"] != feed:
                continue
            x = pd.ExcelFile(file(k), engine="calamine")
            sheet = next(
                (
                    s
                    for s in x.sheet_names
                    if ("provider level" if feed == "ae" else "trust by sector")
                    in s.lower()
                ),
                x.sheet_names[0],
            )
            try:
                f = x.parse(sheet, header=None)
                a, t, adapter = parse(f, feed, v["period"])
            except Exception:
                print("FAILED", k, x.sheet_names, sheet, flush=True)
                raise
            v.update(
                published=value(f, "Published"),
                revised=value(f, "Revised"),
                label=value(f, "Period"),
                schema=adapter,
            )
            adapters.setdefault(adapter, []).append(k)
            parts.append(a)
            totals.append(dict(period=v["period"], **t.to_dict()))
        a = pd.concat(parts, ignore_index=True)
        # Keep valid totals, suppress impossible component pairs and retain originals.
        original = a.copy()
        if feed == "ae":
            for i in (1, 2, 3):
                pair = [f"w{i}", f"o{i}"]
                a.loc[(a[pair] < 0).any(axis=1), pair] = np.nan
        else:
            for s in sectors[1:]:
                pair = ["open_" + s, "used_" + s]
                a.loc[a[pair[1]] > a[pair[0]] + 0.001, pair] = np.nan
        component = (a.isna() & original.notna()).any(axis=1)
        original[component].to_csv(OUT / (feed + "_components.csv"), index=False)
        b, bad, dups = validate(a, feed)
        bad.to_csv(OUT / (feed + "_quarantine.csv"), index=False)
        checks = (
            ["attend", "admit", "within4", "over4", "dta4", "dta12"]
            if feed == "ae"
            else ["open_all", "used_all"]
        )
        comp = (
            b.groupby("period")[checks].sum(min_count=1)
            - pd.DataFrame(totals).set_index("period")[checks]
        )
        comp.insert(0, "feed", feed)
        control.append(comp.reset_index())
        quality.append(
            {
                "feed": feed,
                "rows": len(a),
                "accepted": len(b),
                "quarantined": len(bad),
                "componentRows": int(component.sum()),
                "duplicates": dups,
                "missing": a.isna().sum().to_dict(),
                "missingPct": (a.isna().mean() * 100).round(2).to_dict(),
                "start": b.period.min(),
                "end": b.period.max(),
                "periods": b.period.nunique(),
                "codes": b.code.nunique(),
            }
        )
        print(
            feed,
            b.region.value_counts().head(20),
            comp[comp[checks].abs().max(axis=1) > 0.01].head(),
            bad.head(),
        )
        save(b, feed)
        if feed == "ae":
            ae = b
        else:
            save(
                pd.DataFrame(totals).drop(columns=["name", "code", "region"]),
                "bed_totals",
            )
    x = pd.ExcelFile(file("national_monthly"))
    activity = x.parse("Activity", header=None)
    performance = x.parse("Performance", header=None)
    files["national_monthly"]["published"] = value(activity, "Published")
    n = activity.iloc[14:, [1, 2, 3, 4, 5, 9, 10, 11, 12, 13]].copy()
    n.columns = [
        "period",
        "t1",
        "t2",
        "t3",
        "attend",
        "via",
        "other",
        "admit",
        "dta4",
        "dta12",
    ]
    p = performance.iloc[14:, 1:10].copy()
    p.columns = ["period", "w1", "w2", "w3", "within4", "o1", "o2", "o3", "over4"]
    n = n.merge(p, on="period", validate="1:1")
    n.period = pd.to_datetime(n.period).dt.strftime("%Y-%m")
    n = n[n.period >= ae.period.min()].copy()
    numbers(n, fields)
    save(n, "england")
    comp = n.set_index("period")[fields] - ae.groupby("period")[fields].sum(min_count=1)
    print(
        "national mismatches",
        comp.abs().max(),
        comp[comp.abs().max(axis=1) > 0].index.tolist(),
    )
    comp.insert(0, "feed", "time series")
    control.append(comp.reset_index())
    save(pd.concat(control, ignore_index=True), "reconciliation")
    site = pd.read_csv(
        file("sites_directory"),
        sep="¬",
        encoding="latin1",
        engine="python",
        usecols=[
            "OrganisationCode",
            "OrganisationName",
            "ParentODSCode",
            "Latitude",
            "Longitude",
            "Sector",
        ],
    )
    site = site[
        site.ParentODSCode.isin(ae.code)
        & site.Latitude.between(49, 56)
        & site.Longitude.between(-7, 2)
    ].copy()
    site.columns = ["site", "sector", "name", "lat", "lon", "code"]
    print(site.head())
    save(site.drop_duplicates("site"), "sites")
    ambulance = pd.read_excel(file("ambulance_daily"), header=None)
    files["ambulance_daily"]["published"] = next(
        (str(v) for v in ambulance[0] if "Published on" in str(v)), None
    )
    amb = []
    for j, t in ambulance.iloc[2].dropna().items():
        if j < 3:
            continue
        row = ambulance.iloc[7]
        amb.append(
            {
                "day": pd.Timestamp(t).strftime("%Y-%m-%d"),
                "known": row[j],
                "over30": row[j + 2],
                "over60": row[j + 4],
                "unknown": row[j + 5],
                "handovers": row[j + 6],
            }
        )
    daily = pd.DataFrame(amb)
    book = pd.ExcelFile(file("sitrep_daily"))
    for tab, keys in [
        ("Adult critical care", ["critical_open", "critical_used"]),
        ("Total G&A beds", ["acute_open", "acute_used"]),
        ("A&E Closures", ["closures"]),
        ("A&E Diverts", ["diverts"]),
        ("Beds Occ by long stay patients", ["stay7", "stay14", "stay21"]),
    ]:
        frame = book.parse(tab, header=None)
        files["sitrep_daily"]["published"] = value(frame, "Published")
        assert "All Acute Trusts" in str(frame.iloc[15, 4])
        for j, key in enumerate(keys):
            dates = pd.to_datetime(
                frame.iloc[13 if len(keys) > 1 else 14, 5 :: len(keys)]
            ).dt.strftime("%Y-%m-%d")
            daily[key] = daily.day.map(
                dict(zip(dates, frame.iloc[15, 5 + j :: len(keys)], strict=True))
            )
    save(numbers(daily, daily.columns[1:]), "daily")
    Path("web/regions.json").write_bytes(file("boundary_2024-01").read_bytes())
    (OUT / "quality.json").write_text(
        json.dumps(
            {
                "files": len(files),
                "quality": quality,
                "schemas": {k: len(v) for k, v in adapters.items()},
            },
            indent=2,
        )
    )
    Path("docs/sources.json").write_text(
        json.dumps(files, indent=2, ensure_ascii=False)
    )


if __name__ == "__main__":
    run()
