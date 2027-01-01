"""Generate Tabular import metadata and single-table Power Query expressions."""

import csv
import json
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

p = Path(__file__).parent
tables = {
    "CalendarMonth": (
        "vMonth",
        "MonthStart:d DaysInMonth:i CalendarYear:i MonthNumber:i YearMonth FiscalStartYear:i",
    ),
    "Provider": ("Provider", "Code LatestName FirstReport:d LastReport:d"),
    "Region": ("Region", "Region"),
    "Activity": (
        "vMonthly",
        "MonthStart:d Code Region ReportedName Attend:i Within4:i Over4:i Admit:i Via:i Other:i Dta4:i Dta12:i Pressure:f",
    ),
    "DepartmentDetail": (
        "vDepartment",
        "MonthStart:d Code Region Dept:i Attend:i Within4:i Over4:i",
    ),
    "Capacity": (
        "vCapacity",
        "QuarterEndMonth:d Code Region Available:f Occupied:f AcuteOpen:f AcuteUsed:f MaternityOpen:f MaternityUsed:f MentalOpen:f MentalUsed:f LearningOpen:f LearningUsed:f QuarterDays:i",
    ),
    "Outlook": (
        "Outlook",
        "MonthStart:d ScopeName Metric Estimate:f LowerBound:f UpperBound:f Model",
    ),
    "Backtest": (
        "Backtest",
        "MonthStart:d Metric Observed:f Prediction:f SeasonalBaseline:f Method",
    ),
    "Review": (
        "ExceptionLog",
        "MonthStart:d ScopeName Metric Observed:f Expected:f ZScore:f Severity",
    ),
    "Winter": (
        "DailySnapshot",
        "ReportDate:d Known:i Over60:i Handovers:i CriticalOpen:i CriticalUsed:i Diverts:i",
    ),
    "SourceAudit": ("ReleaseLog", "Sha256 SourceURL ReportingPeriod"),
}
typ = {"": "string", "f": "double", "d": "dateTime", "i": "int64"}
mtype = {"": "type text", "f": "type number", "d": "type date", "i": "Int64.Type"}
ratios = [
    "Four-Hour Performance Percentage",
    "Admission Conversion",
    "Timing Coverage",
    "Historical Reference",
    "Year-over-Year Growth",
    "Month-over-Month Demand Growth",
    "Bed Occupancy Percentage",
    "General Acute Occupancy",
    "Regional Performance",
    "England Performance",
    "Department Within Four Hours",
    "Eligible Rate",
    "Handover Delay Share",
    "Critical Care Occupancy",
]


def generate():
    measures = []
    for line in (p / "measures.dax").read_text().splitlines():
        name, expression = line.split(" = ", 1)
        item = {"name": name, "expression": expression}
        if name != "Activity Title":
            item["formatString"] = "0.0%" if name in ratios else "#,0.##"
        measures.append(item)
    out = []
    rel = []
    (p / "queries").mkdir(exist_ok=True)
    for name, (view, spec) in tables.items():
        cols = []
        conversions = []
        for field in spec.split():
            col, _, code = field.partition(":")
            cols.append(
                {
                    "name": col,
                    "dataType": typ[code],
                    "sourceColumn": col,
                    "summarizeBy": "none",
                }
            )
            conversions.append('{"' + col + '", ' + mtype[code] + "}")
            if name not in ["Provider", "CalendarMonth", "Region"]:
                target = {
                    "MonthStart": ("CalendarMonth", "MonthStart"),
                    "QuarterEndMonth": ("CalendarMonth", "MonthStart"),
                    "Code": ("Provider", "Code"),
                    "Region": ("Region", "Region"),
                }.get(col)
                if target:
                    rel.append(
                        {
                            "name": str(
                                uuid5(NAMESPACE_URL, "insight/" + name + "/" + col)
                            ),
                            "fromTable": name,
                            "fromColumn": col,
                            "toTable": target[0],
                            "toColumn": target[1],
                            "crossFilteringBehavior": "oneDirection",
                        }
                    )
        fields = ", ".join('"' + r["name"] + '"' for r in cols)
        expr = (
            'let\n    Db = Sql.Database("localhost", "Insight"),\n    Rows = Db{[Schema="dbo", Item="'
            + view
            + '"]}[Data],\n    Selected = Table.SelectColumns(Rows, {'
            + fields
            + "}),\n    Typed = Table.TransformColumnTypes(Selected, {"
            + ", ".join(conversions)
            + '}, "en-GB")\nin\n    Typed'
        )
        (p / "queries" / (name + ".pq")).write_text(expr + "\n")
        tab = {
            "name": name,
            "columns": cols,
            "partitions": [
                {
                    "name": name,
                    "mode": "import",
                    "source": {"type": "m", "expression": expr.splitlines()},
                }
            ],
        }
        if name == "Activity":
            tab["measures"] = measures
        out.append(tab)
    model = {
        "name": "NHS Insight",
        "compatibilityLevel": 1600,
        "model": {
            "culture": "en-GB",
            "defaultPowerBIDataSourceVersion": "powerBI_V3",
            "tables": out,
            "relationships": rel,
        },
    }
    (p / "model.bim").write_text(json.dumps(model, indent=2) + "\n")
    with (p / "relationships.csv").open("w", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=list(rel[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rel)


if __name__ == "__main__":
    generate()
