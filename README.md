# NHS Insight · Healthcare Performance & Predictive Analytics

**Turning Healthcare Data into Better Operational Decisions**

[Open the dashboard](https://gajjarpratham001-web.github.io/NHS-Insight/) · [Read the management report](web/reports/management.pdf) · [Excel workbook](web/reports/management.xlsx) · [Power BI model](powerbi/) · [Pratham Gajjar](https://gajjarpratham001-web.github.io/)

How can a performance analyst tell whether a rise in emergency visits coincides with longer waits, or whether the reporting population changed? NHS Insight joins nine years of public releases from England, preserves gaps in provider returns and separates observed measures from projections and hypothetical capacity scenarios.

![NHS Insight showing England emergency care activity, year-on-year changes and department mix](screenshots/overview.png)

## What the data shows

* **Demand rose while four-hour performance fell.** England recorded 2,470,936 A&E visits in November 2026, up 5.3% on November 2025. The proportion completed within four hours fell from 74.2% to 73.0%. Both comparisons use full calendar months. [Review the trend](https://gajjarpratham001-web.github.io/NHS-Insight/#waits).
* **The timing definition matters.** In November, 667,153 attendances exceeded four hours from arrival. Separately, 62,535 waits exceeded 12 hours following a decision to admit. These counts cannot be added. [Explore emergency admissions](https://gajjarpratham001-web.github.io/NHS-Insight/#admissions).
* **Regional averages hide differences in services.** London reported 75.5% within four hours and the South West 70.0%. The 5.5 percentage point difference warrants examining department mix, volume and reporting coverage before judging a provider. [Compare providers](https://gajjarpratham001-web.github.io/NHS-Insight/#trusts).
* **Capacity and demand move together.** Across 38 complete quarters, general and acute overnight occupancy had Spearman correlations of +0.596 with emergency admissions and −0.454 with four-hour performance. Seasonality, case mix, the pandemic and provider changes can affect both sides of these relationships.

## Explore the product

The 16 pages support performance review, peer comparisons, management reporting and training exercises for analysts and service planners. The public dashboard runs in the browser against a compressed release. No account or API key is required. The local Streamlit edition queries DuckDB. SQL Server provides a separate relational warehouse for reproducible business intelligence work.

| Start with | Then try |
| --- | --- |
| [Map](https://gajjarpratham001-web.github.io/NHS-Insight/#map) | Choose a reporting region, inspect occupancy or projected visits and open a parent provider from a directory location. |
| [Forecasts](https://gajjarpratham001-web.github.io/NHS-Insight/#forecast) | Switch between attendances, admissions and performance. Compare the error band with the held-out months on Model performance. |
| [Operational pressure](https://gajjarpratham001-web.github.io/NHS-Insight/#pressure) | Change the weights and review the component rates. Check flagged changes against coverage before investigating. |
| [Allocation](https://gajjarpratham001-web.github.io/NHS-Insight/#plan) | Change length of stay and capacity limits. Compare the optimised and equal-share gaps. Export the inputs with results. |
| [Reports](https://gajjarpratham001-web.github.io/NHS-Insight/#reports) | Select a regional or provider briefing, print it, or download the national PDF, Excel workbook, CSV or Parquet tables. |

![Regional boundaries and hospital directory markers](screenshots/map.png)
![Scenario inputs and regional bed-equivalent allocation](screenshots/plan.png)

## Data and processing

| Source | Coverage in the supplied release | Grain |
| --- | --- | --- |
| [NHS England A&E and admissions](https://www.england.nhs.uk/statistics/statistical-work-areas/ae-waiting-times-and-activity/) | April 2017 – November 2026 | 24,829 provider-months, 295 codes and 116 national controls |
| [KH03 overnight beds](https://www.england.nhs.uk/statistics/statistical-work-areas/bed-availability-and-occupancy/bed-data-overnight/) | April–June 2017 to July–September 2026 | 7,374 provider-quarters, 217 codes |
| [Winter situation reports](https://www.england.nhs.uk/statistics/statistical-work-areas/uec-sitrep/) | 23 November – 27 December 2026 | 35 days, separate national series |
| [NHS.UK hospital directory](https://assets.nhs.uk/data/foi/Hospital.csv) | Retrieved 1 January 2027 | 659 locations linked to 158 A&E parent codes across the full period |
| [ONS Geography](https://geoportal.statistics.gov.uk/) | January 2024 NHS England regions | Seven generalised polygons |

The [release manifest](docs/sources.json) records the 159 input URLs, retrieval times, SHA-256 checksums, reported dates and revisions where available. The latest monthly file was published on 10 December 2026. No synthetic daily observations or patient records are used.

### Architecture

```mermaid
flowchart LR
  A[Public XLS XLSX CSV GeoJSON] --> B[Python ETL]
  B --> C[Validated Parquet]
  C --> D[Forecasts and statistics]
  D --> E[Versioned aggregate release]
  E --> F[SQL Server 2022]
  F --> G[Views and T-SQL]
  G --> H[Power Query and Tabular model]
  E --> I[DuckDB and Streamlit]
  E --> J[Plotly and Leaflet on GitHub Pages]
  E --> K[PDF Excel CSV Parquet]
```

### From publication to report

```mermaid
flowchart LR
  Fetch[Discover releases] --> Cache[Cache immutable copies]
  Cache --> Verify[Check fingerprints and layout]
  Verify --> Parse[Read provider rows and controls separately]
  Parse --> Checks[Keys and consistency checks]
  Checks --> Exceptions[Exclude and audit exceptions]
  Checks --> Facts[Preserve valid facts and missing data]
  Facts --> Reconcile[Compare national series]
  Reconcile --> Tests[Train and evaluate models]
  Tests --> Publish[Build reports and run tests]
```

Two historical A&E layouts and the quarterly bed layout are parsed separately. After excluding one empty row, provider sums reproduce the national monthly totals for attendance, admissions, both arrival timing counts and both decision-to-admit thresholds. Timing results were missing for 686 retained rows. [Quality exceptions](docs/quality/) preserve affected source components. See [definitions, controls and assumptions](docs/methods.md).

### SQL Server

```mermaid
erDiagram
  PERIOD ||--o{ AE : month
  PROVIDER ||--o{ AE : reports
  REGION ||--o{ AE : groups
  AE ||--o{ DEPARTMENT : splits
  PERIOD ||--o{ BEDS : quarter_end
  PROVIDER ||--o{ BEDS : reports
  REGION ||--o{ BEDS : groups
  PERIOD ||--o{ OUTLOOK : forecasts
  PERIOD ||--o{ BACKTEST : evaluates
  PERIOD ||--o{ EXCEPTIONLOG : flags
```

The [schema](database/001.sql) uses primary and foreign keys, constraints, indexes, transactional month replacement and views for reporting. Daily snapshots and the release audit are independent. The [37-query catalogue](database/analytics.sql) covers rolling windows, peer percentiles, seasonal comparisons, gaps, rankings, occupancy and model projections. The [Power BI package](powerbi/README.md) includes 11 Power Query imports, 48 DAX measures, relationship definitions, a theme, a Tabular model and ten report page designs. Desktop rendering and DAX execution require validation in Power BI.

Use a **dedicated development database**. A refresh replaces facts in scope. Do not point the loader at an operational system. Set DATABASE_URL to a SQLAlchemy mssql+pymssql URL using an authorised account, then run `python warehouse.py --sqlserver`. Alternatively, use the Compose profile below. The connection URL is never stored in the repository.

## Forecast evaluation

Eight methods competed on three chronological validation windows. The selected method for each series was fixed before testing December 2025 – November 2026. MAE and RMSE use counts for activity and percentage points for performance.

| England outcome | Validation selection | Test MAE | RMSE | WAPE | MASE | Band coverage |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| A&E attendances | Three-month moving average | 89,311 | 109,714 | 3.736% | 0.382 | 91.7% |
| Emergency admissions | Random forest | 9,802 | 12,859 | 1.829% | 0.253 | 100% |
| Four-hour performance | Seasonal naive | 1.079 | 1.333 | 1.444% | 0.292 | 100% |

The simple seasonal baseline actually beat the selected models on the test year for visits and admissions. For example, SARIMA achieved a visit MAE of 44,063. Changing the selection after seeing the holdout would bias the evaluation. The dashboard preserves the original selections. TreeSHAP explains the XGBoost comparator, while robust STL describes historical seasonality. [Model cards and evaluation](docs/models.md) · [Forecast CSV](web/reports/forecasts.csv)

![Test predictions and errors for eight methods](screenshots/models.png)

## Run locally

Python 3.12 is the tested version. The bundled data works without re-downloading any NHS files.

```bash
git clone --branch nhs-insight --single-branch https://github.com/gajjarpratham001-web/gajjarpratham001-web.github.io.git NHS-Insight
cd NHS-Insight
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.lock
python warehouse.py
streamlit run streamlit_app.py
```

For Windows PowerShell on x64 use the following in the project folder. The direct dependency list allows platform-specific packages. The Linux lock targets the Docker image.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe warehouse.py
.\.venv\Scripts\python.exe -m streamlit run streamlit_app.py
```

If xgboost-cpu wheels are unavailable on Windows, use xgboost of the same version in place of that entry or use Docker Desktop with Linux containers. To view the static edition alone, run `python -m http.server 5260 --bind 127.0.0.1 --directory web` and open http://127.0.0.1:5260/.

### Docker

Run `docker compose up --build app` and open http://127.0.0.1:8501/. To run the optional SQL Server 2022 Developer container on x86-64, review Microsoft's developer licence first. Starting that profile accepts its EULA. Copy .env.example to .env, supply a unique strong local MSSQL_SA_PASSWORD, and keep it outside version control.

```bash
docker compose --profile sql up -d sqlserver
docker compose --profile sql run --build --rm load
docker compose --profile sql down
```

The warehouse volume persists across stops. Only loopback ports are published. No password is required to use the public site or the default DuckDB edition.

### Refresh and test

```bash
python refresh.py --refresh
python reports.py --scope London --out reports/london
python reports.py --scope R0A --out reports/R0A
python -m pytest -q
ruff check .
ruff format --check .
```

Run refresh in a separate working copy. It discovers current releases, rechecks content, parses spreadsheets, trains models, generates reports and runs tests. Omit --refresh to reuse unchanged URLs after checking local hashes. Inspect changed layouts, period coverage, exceptions and test results before loading SQL or publishing. Run just `python reports.py` to regenerate national downloads from the included snapshot. [Deployment and user guide](docs/guide.md) · [Development report](docs/development.md)

## Responsible use

Independent educational portfolio project by Pratham Gajjar, MSc Artificial Intelligence, University of East London. No official NHS affiliation. The public site is a dated release. It does not provide patient advice, clinical quality scores or safe staffing estimates. Future work includes vintage-aware forecasting, richer provider succession history and validation in Power BI Desktop.

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). NHS England and NHS.UK retain rights in source materials. Contains National Statistics data and OS data © Crown copyright and database right 2024. Original code is under the [MIT licence](LICENSE). Third-party font, Plotly, Leaflet and marker-cluster licence notices are in [web/lib](web/lib/).
