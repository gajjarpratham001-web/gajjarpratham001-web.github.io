# NHS Insight development report

**Release dated 1 January 2027 · Pratham Gajjar**

[Live dashboard](https://gajjarpratham001-web.github.io/NHS-Insight/) · [Source](https://github.com/gajjarpratham001-web/gajjarpratham001-web.github.io/tree/nhs-insight) · [Portfolio](https://gajjarpratham001-web.github.io/) · [Management report](../web/reports/management.pdf) · [Career materials](career.md)

## Delivery

The release connects public aggregate statistics to Python ETL, SQL Server and DuckDB, a Power BI integration package and 16 analytical views in both the browser and Streamlit. GitHub Pages runs the interactive browser edition from a static data snapshot. The Python environment provides retraining, database loading and report generation. Forecast, anomaly, pressure and scenario outputs are derived analyses. They are not NHS publications.

The existing portfolio contains NHS Insight as card five after LondonPulse. Its first three cards and layout remain unchanged. Desktop shows three projects per view and phones show one. The public source is the nhs-insight branch of the portfolio repository. The GitHub integration denied separate repository creation.

![Published executive overview](../screenshots/overview.png)

## Observed data and quality

| Dataset | Scope | Records |
| --- | --- | ---: |
| NHS England A&E provider files, April 2017 to November 2026 | 295 codes across 116 months | 24,829 |
| National monthly control | England | 116 |
| Reporting region aggregates, April 2019 to November 2026 | Seven areas | 644 |
| Overnight capacity, April 2017 to September 2026 | 217 codes over 38 quarters | 7,374 |
| Matched national activity and capacity | Complete quarters only | 38 |
| Winter reports, 23 November – 27 December 2026 | Daily England observations | 35 |
| NHS.UK directory subset | 158 parent codes | 659 |
| ONS regional geography, January 2024 | NHS England polygons | 7 |

The [manifest](sources.json) contains 159 source inputs. One empty return was quarantined and no duplicate provider keys were found. Two invalid Type 1 timing pairs and 21 invalid specialty bed pairs were withheld from their respective components. There were 686 retained A&E rows without timing results. All six main published national monthly measures reconciled. Two early Type 1 components have one-count differences explained by the exclusions. See [exceptions](quality/) and [definitions](methods.md).

In November 2026, 191 providers reported 2,470,936 attendances and 545,583 emergency admissions. Visits increased 5.3% year on year. Timed four-hour performance was 73.0%, down 1.2 percentage points. There were 62,535 waits over twelve hours from decision to admit. England general and acute overnight occupancy was 90.6% in the quarter to September 2026. A descriptive rank correlation of −0.454 links occupancy with four-hour performance over matched quarters. Causality cannot be inferred.

## Forecasts and planning

Eight methods per national outcome were evaluated on historical windows. The test held out December 2025 through November 2026. The package includes 1,513 projection rows across national, regional, provider and quarterly series. See the [model cards](models.md) for baseline comparisons and all assumptions.

| Measure | Selected on validation | Test MAE | Test WAPE | Empirical interval coverage |
| --- | --- | ---: | ---: | ---: |
| Attendances | Three-month mean | 89,311 | 3.736% | 11 of 12 |
| Admissions | Random forest | 9,802 | 1.829% | 12 of 12 |
| Four-hour performance | Seasonal naive | 1.079 percentage points | 1.444% | 12 of 12 |

The held-out annual repeat outperformed the selected visit and admission models. TreeSHAP explains the XGBoost comparison. Seasonal screening produced 3,279 measure-level flags, including 18 in the latest month, across nested areas. Flags require investigation.

The hypothetical allocation study illustrates a drop from 10,562 to 9,062 unmet bed equivalents under the default assumptions. It uses seven regional projections and 2,000 triangular demand samples per region. The result excludes staffing, transfers and elective workloads. No clinical effectiveness or safety inference is supported.

![Forecast evaluation](../screenshots/models.png)

## Verification

* 17 pytest cases passed locally, including all 16 Streamlit pages. One third-party pytest plugin deprecation warning was observed in the shared Python environment.
* A separate refresh re-discovered the upstream files, reused hash-verified cached inputs, parsed releases, retrained models and rebuilt the reports. All 17 tests passed again. The decompressed dashboard payload matched the published values except for the training timestamp.
* GitHub Actions passed the 17 tests, Ruff, JavaScript syntax, Docker image build, Compose service startup, dedicated database initialisation, warehouse load and Streamlit health check.
* SQL Server 2022 Developer loaded the facts and executed the 37 analytical queries. All 11 Power Query sources were checked for required fields. [Validation run](https://github.com/gajjarpratham001-web/gajjarpratham001-web.github.io/actions/runs/53148132563).
* The live Pages release passed Chromium tests at 1440 and 390 pixels across 16 routes. Tests exercised region and provider controls, CSV downloads, pagination, map overlays and search, budget changes, allocation agreement with SciPy and all four report downloads. Each of the 20 deployed assets returned HTTP 200 and matched its local file byte for byte.
* The live portfolio passed initial and final card visibility, preview, keyboard and touch checks. Four mobile swipes reached card five. Tapping its link opened Executive overview.
* Report checks covered workbook cells, charts, the CSV and Parquet pack and scoped report generation. The three-page PDF was rendered and inspected. Screenshots are from the running dashboard.

## Startup and boundaries

Use the [live site](https://gajjarpratham001-web.github.io/NHS-Insight/) without credentials or run `docker compose up --build app` from the source checkout and visit http://127.0.0.1:8501/. See [installation](../README.md#run-locally) and [release operations](guide.md). To set up Power BI, load the dedicated SQL Server database, import the 11 M queries, create the 12 relationships, add 48 DAX measures and apply the theme using the [ten-page guide](../powerbi/README.md).

Power BI Desktop was unavailable on the Linux host. The model metadata and source columns were checked. DAX evaluation, native visuals, semantic model import and Windows desktop installation remain to be verified. No PBIX is supplied. Revisions, changes of reporting organisation and case mix limit comparability. Site coordinates are directory locations. No ICB or population rates are inferred. Additional work for operational adoption would require prospective validation, richer service history, governance, monitoring and practitioner review.
