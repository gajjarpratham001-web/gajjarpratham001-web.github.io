# LondonPulse development report

[Public application](https://gajjarpratham001-web.github.io/LondonPulse/) · [Project source](https://github.com/gajjarpratham001-web/gajjarpratham001-web.github.io/tree/londonpulse) · [Portfolio](https://gajjarpratham001-web.github.io/)

## Release

The historical application is live under /LondonPulse/ on GitHub Pages. The connected GitHub integration returned HTTP 403 for new repository creation. The project therefore has a dedicated **londonpulse** source branch in the existing portfolio repository, with its own root, documentation, CI workflow and history. The main branch publishes the compiled application and updated portfolio. Existing projects retain their order. Three posters fit on desktop and one on narrow screens. Swipe, trackpad, buttons and keyboard arrows move the gallery.

## Delivered analysis

* The pipeline retrieves genuine TfL Network Demand, station footfall, Santander Cycles, BikePoint, StopPoint and rail status records. It also uses GOV.UK holidays, ONS borough geography and Open-Meteo weather. [Provenance and validation](../docs/data.md)
* The warehouse contains 1,456 days of Tube and bus demand from 1 January 2023 to 26 December 2026, 623,999 station-days, 182 cycling days and 4,121,182 accepted hires aggregated into reporting tables. The trip cohort ends on 31 May 2026. Three out-of-window hires were excluded. [Database design](../docs/database.md)
* The 15 views cover the executive dashboard, map, passenger demand, peak hours, forecasting, cycle hire, redistribution, disruptions, anomalies, simulation, network, downloads, quality, model evaluation and project information.
* The map links 409 of 437 station names and 763 of 809 dock IDs. The network graph covers all observed directed connections, with the most frequent 2,000 pairs available in the app. The status snapshot covers 19 rail lines.
* In the final passenger window, 210.548 million journeys were recorded over 28 days, down 5.5% from 222.791 million in the previous period. Treat the Christmas period separately when making staffing decisions.
* The cycle demand peak was 08:00–08:59 with 415,052 starts over six months. The illustration for a 35% initial fill and up to 100 bike transfers reduced hypothetical unmet net departures from 341 to 241 over 51 transfer links. Total straight-line bike-distance was 26.883 km. This represents simulated stock allocation only.

## Forecast results

Six methods competed on eight expanding validation weeks. The table gives the selected method's errors over the next four rolling test weeks. Lower WAPE is better.

| Series | Selected method | Test MAE | WAPE | Seven-day prediction |
|---|---|---:|---:|---:|
| Tube + bus | Random forest | 411,012 | 5.47% | 40,766,953 |
| Tube | Random forest | 256,214 | 7.84% | 16,668,008 |
| Bus | Random forest | 144,260 | 3.39% | 23,031,255 |
| Cycles | Ridge | 2,456 | 8.77% | 213,046 |

The forward windows are 27 December 2026 through 2 January 2027 for passengers and 1–7 June 2026 for cycling. The combined model reduced test MAE by about 54% relative to repeating the previous week. For cycling the four-week weekday average had a slightly lower test WAPE of 8.67%. These estimates are tied to the historical cutoffs. [Model design and uncertainty](../docs/models.md)

## Checks performed

| Check | Outcome |
|---|---|
| PostgreSQL 16 | Loaded and reloaded the snapshots. All 27 SQL queries executed. |
| Python | 29 pytest checks passed, including database, API, input errors, forecasts and optimisation. Local runner reported two dependency deprecation warnings. |
| Frontend | TypeScript, ESLint, production build and two Node solver tests passed. Vite warns about the separate Plotly bundle exceeding 500 kB. |
| Browser | Tested all 15 pages in Chromium at 1,440 px and 390 px on the published URL, including date errors, map interactions, toggles, CSV and Parquet downloads. |
| Portfolio | Tested both widths on the public site. Simulated touch gestures moved from the first card through the fourth. Opening LondonPulse displayed Executive overview. |
| Hosting | [GitHub Actions checks](https://github.com/gajjarpratham001-web/gajjarpratham001-web.github.io/actions/runs/53067917447) and [portfolio deployment](https://github.com/gajjarpratham001-web/gajjarpratham001-web.github.io/actions/runs/53068087385) passed. |
| Docker | Validated Compose, built both images using a temporary build-only CA mount for the cloud proxy, started all three services and verified the web proxy and database-backed health and overview endpoints. |

## Reproduce

Clone the londonpulse branch, generate a local password and run the seeded Docker stack. No password, login or API key is required for the public site.

```bash
git clone --single-branch -b londonpulse https://github.com/gajjarpratham001-web/gajjarpratham001-web.github.io.git LondonPulse
cd LondonPulse
test -f .env || python3 -c 'import secrets;print("POSTGRES_PASSWORD="+secrets.token_hex(24))' > .env
docker compose up --build
```

Local app http://localhost:5173 · Swagger http://localhost:8590/docs

[Full instructions](../docs/deployment.md) cover raw ingestion, retraining, the API and scheduling. [Power BI instructions](../docs/power-bi.md) include table relationships and DAX. [CV and LinkedIn copy](career.md) summarise the results.

## Boundaries and remaining work

GitHub Pages serves exported analytical responses. PostgreSQL and FastAPI run in the self-hosted stack. The release does not automatically refresh, and the status snapshot is unsuitable for measuring disruption frequency or causality. A collector is provided for future observations. Bus stops are sampled. Hourly analysis uses cycle timestamps. Rail entry intensity is a demand proxy, not an occupancy estimate.

A longer cycle history, official station crosswalks, additional holiday validation and observed historical stock would improve operational use. Scenario controls use explicit multipliers. Weather effects, route diversion, closure effects and event attendance are not modelled. The release uses forest feature importance, with no SHAP implementation or native PBIX file.
