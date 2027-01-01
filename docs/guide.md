# Using and deploying NHS Insight

## Five useful routes

1. Start at the [public overview](https://gajjarpratham001-web.github.io/NHS-Insight/). At narrow widths, use the menu button. Choose England or a reporting region and a through-month. The activity line compares the current period with the corresponding period one year earlier. Export CSV downloads the underlying selected history.
2. On Trust benchmarking, use the minimum volume, reporting area and ranking measure to form a peer set. Select two provider codes to compare time series. Select a provider name to open its profile. Codes linked to previous organisations remain distinct. A missing value appears as a dash. Avoid reading a high volume rank as high clinical quality.
3. On A&E waiting times, switch department type. Compare the four-hour arrival indicator with the separately labelled decision-to-admit series on Emergency admissions. Then inspect Seasonal demand to see daily averages and the England decomposition.
4. In Geography, switch from regional polygons to directory clusters. Click a marker to see the parent and open its reported history. Search by name or code. The next-month forecast uses the latest release. The occupancy layer uses the latest available quarter ending by the selected month. The map's pressure score uses default weights.
5. Under Demand forecasting, choose an area and measure. Inspect Model performance for honest held-out comparisons and Explainable AI for the XGBoost alternative. In Resource allocation, try a regional floor and a five-day stay. Lower the budget below the floors to check the infeasible state. Use Reset assumptions to restore the illustration.

Management reports offers prebuilt national downloads and a printable briefing for a selected scope. Data quality links to the release manifest and shows missing data. For a regional or provider workbook, run the scoped Python commands in the README. Its area history uses the most recent reported month for that code. National context and the scenario panel use the latest separate releases.

## Release operations

Use Python 3.12 from the repository root. The pinned direct packages are in requirements.txt and the Linux resolution in requirements.lock. Keep .env, raw files, credentials, virtual environments and local databases out of Git.

| Command | Result |
| --- | --- |
| `python fetch.py` | Discover the supported monthly, quarterly and winter releases. Reuse the cached hash for the same URL. Use --refresh for changes at stable URLs. |
| `python etl.py` | Validate hashes and spreadsheet layouts. Write data/processed, docs/sources.json and web/regions.json. |
| `python forecast.py` | Fit eight methods for three outcomes. Save forecasts, diagnostics, training metadata and joblib artefacts. |
| `python analytics.py` | Calculate derived indicators, matched quarters, flags and planning inputs. Rebuild DuckDB and web/insight.json.gz. |
| `python warehouse.py` | Rebuild DuckDB from the supplied release, without any raw files. |
| `python warehouse.py --sqlserver` | Run schema batches, refresh the dedicated SQL database, reconcile, inspect BI columns and execute the SQL catalogue. |
| `python reports.py` | Regenerate the national report pack and zipped CSV and Parquet tables. |
| `python refresh.py --refresh` | Run the data stages from download through reports and tests. It neither connects to SQL Server nor publishes externally. |

When a release changes, review all period boundaries and the manifest diff. Compare data/processed/*_components.csv and *_quarantine.csv with docs/quality and update the audit copies. Check publication dates against the source pages, separate published targets from historical references and revise text summaries and benchmarks if affected. A new financial year or changed workbook can require a parser update. Re-run all tests before replacing a previous release. No scheduler or automatic public push is configured.

For local browser testing install Playwright separately with `python -m pip install playwright`. The included Linux test expects /usr/bin/chromium. Start `python -m http.server 5260 --bind 127.0.0.1 --directory web`, then in another terminal run `python scripts/browser.py http://127.0.0.1:5260/ complete`. This updates genuine screenshots. CI validates the warehouse, lint, Python tests and Docker services independently of the browser check.

## Publishing

The **nhs-insight** source branch is separate from the **main** branch that serves the portfolio. The deployment is the contents of web/ in main's NHS-Insight/ folder, preserving the case and local library licences. Test the folder through HTTP rather than file URLs, since the app fetches aggregate assets. Open it with a recent browser supporting DecompressionStream. The GitHub Pages edition has no server or credentials. It calculates the index and allocation locally. Server-side training and report generation are Python tasks.

The portfolio uses a fifth article with preview image assets/demo4.webp and cover assets/nhs.webp. Existing gallery logic computes the visible range and supports touch, buttons and keyboard navigation. A documentation-only change on the source branch requires no portfolio update.
