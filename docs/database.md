# PostgreSQL warehouse

The [initial migration](../sql/001_schema.sql) is idempotent. Run the loader against a dedicated database. It creates tables, replaces analytic facts and snapshot bundles within one transaction, and refreshes a monthly materialised view. Status events append by collection timestamp, line, status and reason. Run schema changes as new ordered migrations before loading a new format.

```mermaid
erDiagram
  dim_date ||--o| fact_demand : day
  dim_date ||--o| fact_cycle_day : day
  dim_date ||--o{ fact_footfall : day
  dim_station ||--o{ fact_footfall : station
  dim_dock ||--o{ fact_dock_hour : dock
  dim_dock ||--o{ fact_top_od : origin
  dim_dock ||--o{ fact_top_od : destination
  fact_forecast {
    text series PK
    date day PK
    int prediction
    int low
    int high
    text model
  }
  status_log {
    timestamptz observed PK
    text line PK
    text status PK
    text reason PK
    int code
  }
```

| Relation | Grain and interpretation |
|---|---|
| dim_date | Local date, public holiday and ISO weekday, Monday = 1 |
| fact_demand / v_daily | One day of Tube and bus volume. The view adds the combined figure and calendar fields |
| fact_footfall / v_station | One reporting station and date. The view adds geographical attributes |
| monthly_station | First calendar day of month and station, entry/exit totals and reported days |
| dim_dock | One hire terminal ID with historical totals, coordinates where known, estimated morning flows and weighted PageRank |
| fact_dock_hour | Dock, ISO weekday and hour over the full cycling window. Missing combinations imply zero observed starts |
| fact_cycle_day | Hire start date with weather observations |
| fact_top_od | Top 2,000 ordered dock pairs by trip count. The matrix omits the long tail. PageRank uses the full network |
| fact_forecast | Series and target date. Future dates sit outside the observed calendar |
| status_log | One distinct line/status/reason per retrieval. Several notices may coexist |
| snapshots | Gzip payloads for consistent, low-round-trip UI reads |

Primary keys enforce fact grain. A secondary index on date and descending entry taps supports day-specific rankings. The monthly materialisation avoids scanning over 600,000 facts on repeated comparisons. The loader uses COPY, runs ANALYZE and checks the recorded row count. Use EXPLAIN (ANALYZE, BUFFERS) on a specific read to check your instance.

[27 business queries](../sql/analytics.sql) cover period comparisons, upper-tail demand, missing observations, time-of-day staffing, directed flows, weather associations, station concentration, forecast reconciliation and status snapshots. Use a read-only role for BI access. Never expose database credentials in the public site.
