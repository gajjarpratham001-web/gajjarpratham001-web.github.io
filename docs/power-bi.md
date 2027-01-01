# Power BI guide

For the fastest start, open [Reports](https://gajjarpratham001-web.github.io/LondonPulse/#reports) and download daily demand, cycle activity, docks, directed pairs and forecasts as Parquet. In Power BI Desktop choose **Get data → Parquet**. Use CSV for flags or transfer plans. Rename imported queries to the warehouse table names before using the measures below. CSV files have a UTF-8 BOM and comma delimiters.

For the warehouse, choose **Get data → PostgreSQL database**, server `localhost:55432`, database `pulse`, and Import mode. Authenticate with local database credentials. Select v_daily, v_station, fact_cycle_day, dim_dock, fact_dock_hour, fact_top_od and fact_forecast. Avoid combining raw facts and their equivalent reporting views in the same visual.

Create a Calendar table covering observed and forecast dates. Mark it as a date table and link Calendar[Date] one-to-many to each daily table's day field. Connect dim_dock[id] to fact_dock_hour[dock]. Reference dim_dock twice as Origins and Destinations for the two keys in fact_top_od. Keep cross-filter directions single. Do not link station names to cycle terminal names. Only apply the Calendar slicer to time-resolved facts.

```dax
Observed journeys = SUM(v_daily[journeys])

Average per reporting day =
DIVIDE([Observed journeys], DISTINCTCOUNT(v_daily[day]))

Bus share =
DIVIDE(SUM(v_daily[bus]), [Observed journeys])

Prior week volume =
CALCULATE([Observed journeys], DATEADD('Calendar'[Date], -7, DAY))

Weekly change =
DIVIDE([Observed journeys] - [Prior week volume], [Prior week volume])

Cycle hires = SUM(fact_cycle_day[hires])

Dock imbalance = SUM(dim_dock[returns]) - SUM(dim_dock[starts])

Selected forecast =
IF(HASONEVALUE(fact_forecast[series]), SUM(fact_forecast[prediction]))
```

Use a journey trend line, weekday/hour matrix, ranked station bars and a single-select forecast series. The combined model already targets the sum, so never total all forecast series. Show reported station-days alongside tap counts. Directed pairs cover only the retained top 2,000. A native PBIX file is not included.
