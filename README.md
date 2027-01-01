# LondonPulse

**Transport intelligence and demand forecasting for London**  
[Open the dashboard](https://gajjarpratham001-web.github.io/LondonPulse/) · [Planning tool](https://gajjarpratham001-web.github.io/LondonPulse/#redistribution) · [Model comparison](https://gajjarpratham001-web.github.io/LondonPulse/#models) · [Pratham Gajjar](https://gajjarpratham001-web.github.io/)

A planner needs to decide when to review staffing, which stations merit investigation and how far a limited bike transfer budget can go. LondonPulse combines TfL journey counts, station taps and individual hire records across 15 interactive views. The public edition uses a historical snapshot. The repository includes the processing pipeline, trained-model workflow, PostgreSQL warehouse and FastAPI service behind it.

![Executive overview with mode mix, station entries and daily journeys](screenshots/overview.png)

## Three decisions to explore

* **Review a change in demand.** From 29 November to 26 December 2026, Tube and bus journeys totalled 210.55 million, down 5.5% against the prior 28 days. The period includes Christmas. Check weekday and holiday composition before adjusting regular service.
* **Prepare for a cycling peak.** Across 4,121,182 hires, 415,052 began between 08:00 and 08:59. Compare weekday and weekend profiles or inspect a single dock before allocating a morning crew.
* **Allocate limited inventory.** With an assumed 35% opening fill and a 3 km transfer radius, the optimiser assigns 100 bikes over 51 links. Estimated unmet net departures fall from 341 to 241 at 26.883 bike-km. This is a planning exercise using historical flows. It does not measure realised savings.

| Transport map | Redistribution plan |
|---|---|
| ![Clustered station map](screenshots/map.png) | ![Morning bike plan](screenshots/redistribution.png) |
| [Explore stations](https://gajjarpratham001-web.github.io/LondonPulse/#map) | [Change the assumptions](https://gajjarpratham001-web.github.io/LondonPulse/#redistribution) |

## How it works

```mermaid
flowchart LR
  A[TfL, GOV.UK, ONS and Open-Meteo] --> B[Cached files]
  B --> C[Validate, clean, join]
  C --> D[Parquet facts]
  D --> E[Forecasting, flags and graph analysis]
  E --> F[Compressed analytical snapshots]
  F --> G[(PostgreSQL 16)]
  G --> H[FastAPI]
  H --> I[React and TypeScript]
  H --> J[Static exports]
  J --> K[GitHub Pages]
  G --> L[SQL views and Power BI]
```

The pipeline uses pandas, NumPy and PyArrow. Scikit-learn fits the models and NetworkX computes weighted PageRank and minimum-cost flow. The interface uses Vite, React, typed components, CSS, Plotly and Leaflet. It supports light and dark themes, keyboard navigation, interactive maps and Excel-compatible CSV downloads. The API connects through SQLAlchemy and psycopg. A local browser solver keeps the scenario and bike planner usable on static hosting.

## Evidence and coverage

| Source | Observations | Use |
|---|---:|---|
| TfL Network Demand, 1 Jan 2023 to 26 Dec 2026 | 1,456 days | Tube and bus journey counts, 11,288,554,000 in total |
| TfL station footfall over the same window | 623,999 station-days | 437 reporting station names, 409 linked to map stops |
| Santander Cycles, 1 Dec 2025 to 31 May 2026 | 4,121,182 hires | 809 terminal identifiers, 372,349 directed pairs including loops |
| TfL line status | 19 lines in a single collection | Inspect notices, including planned work |

The overview counts Tube and bus journeys only. Station taps include other rail modes. Adding taps to journeys would double-count activity. The bus stop map is a sample. DLR, Overground and Elizabeth line locations and service information do not provide complete mode-level journey totals. Open-Meteo weather is descriptive. No event calendar or disruption history is assumed.

### Out-of-sample evaluation

Each series compares a historical mean, last week, a rolling 28-day mean, the mean of four matching weekdays, Ridge regression and random forest. Eight expanding weekly validation folds select by mean absolute error. Four later, non-overlapping weeks measure performance. Each fold forecasts seven days before training expands again.

| Series | Selected on validation | Test MAE | Test RMSE | WAPE | R² |
|---|---|---:|---:|---:|---:|
| Tube + bus | Random forest | 411,012 | 747,751 | 5.47% | 0.862 |
| Tube | Random forest | 256,214 | 412,438 | 7.84% | 0.815 |
| Bus | Random forest | 144,260 | 275,838 | 3.39% | 0.935 |
| Cycle hires | Ridge | 2,456 | 2,934 | 8.77% | 0.384 |

The combined model reduced test MAE by about 54% relative to last week (899,714). For cycling, the four-week weekday baseline scored 8.67% WAPE on test, slightly better than Ridge. Combined model bounds covered 78.6% of test days. Those results argue for stronger holiday calibration before operational use. [Read the evaluation design](docs/models.md).

![Weekly forecasting view](screenshots/forecast.png)

## Run locally

This code lives on a separate branch of the portfolio repository. Clone only this branch. Docker Compose starts from compact, genuine data and needs no TfL key. Generate a private local database password once.

```bash
git clone --single-branch --branch londonpulse https://github.com/gajjarpratham001-web/gajjarpratham001-web.github.io.git LondonPulse
cd LondonPulse
test -f .env || python3 -c 'import secrets;print("POSTGRES_PASSWORD="+secrets.token_hex(24))' > .env
docker compose up --build
```

Open [the app](http://localhost:5173) and [Swagger](http://localhost:8590/docs). The first start populates the warehouse and refreshes the monthly materialised view. The seeded database should be dedicated to this project. Its analytical tables are replaced on startup. Historical status snapshots are preserved.

[Local Python and Node setup, data refresh, testing and Pages build](docs/deployment.md)

## Project guide

| Area | Start here |
|---|---|
| Provenance, quality, licences and coverage | [Source guide](docs/data.md) · [Ingestion](pipelines/ingest.py) |
| Warehouse and BI | [Data model](docs/database.md) · [27 SQL questions](sql/analytics.sql) · [Power BI measures](docs/power-bi.md) |
| Forecasting and anomaly detection | [Methods](docs/models.md) · [Python](pipelines/forecast.py) |
| Redistribution and scenario assumptions | [Optimisation](docs/optimisation.md) · [Solver](backend/planning.py) |
| Backend | [HTTP reference](docs/api.md) · [FastAPI](backend/main.py) |
| Interface | [React](frontend/src) · [More screenshots](screenshots) |
| Quality controls | [Tests](tests) · [Browser checks](scripts/browser_test.py) · [Build report](reports/development.md) |

## Limitations and next steps

The forecast starts the day after each source window. A later visit does not move that origin. The Pages edition serves exported responses and runs local calculations. It has no persistent API or live database connection. Status monitoring needs repeated collection to measure disruption frequency. Better station crosswalks, longer cycle history and time-stepped stock constraints would improve operational relevance.

Built by Pratham Gajjar. Independent project. Powered by TfL Open Data. Contains OS data © Crown copyright and database rights 2016 and Geomni UK Map data © and database rights [2019]. [Third-party terms](docs/data.md) apply separately from the [MIT software licence](LICENSE).
