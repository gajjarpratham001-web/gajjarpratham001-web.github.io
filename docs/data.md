# Data sources and reproducibility

Powered by TfL Open Data. Contains OS data © Crown copyright and database rights 2016. Geomni UK Map data © and database rights [2019]. LondonPulse is independent of TfL. [TfL transport data terms](https://tfl.gov.uk/corporate/terms-and-conditions/transport-data-service) govern the TfL files and API data. Redistribution of this project's code under MIT does not relicense third-party data.

| Source and terms | Retrieval and coverage | Interpretation |
|---|---|---|
| [TfL Network Demand](https://crowding.data.tfl.gov.uk/) | Network Demand folder, Journeys and StationFootfall CSVs for 2023, 2024 and the combined 2025–26 release. 1 Jan 2023 – 26 Dec 2026 | London-wide daily Tube and bus counts as published, often rounded to thousands. Rail footfall records entry and exit taps at reporting stations. Missing station-days are unknown. Counts do not measure occupancy. |
| [Santander Cycles](https://cycling.data.tfl.gov.uk/) | usage-stats files 433–444, Dec 2025 through May 2026 | Across the scheme's service area. Records contain terminal numbers, hire and return timestamps and duration. No GPS paths. Includes same-dock returns. |
| [TfL Unified API](https://api.tfl.gov.uk/) | StopPoint by mode for Tube, DLR, Overground and Elizabeth line, plus bus page 1. BikePoint for terminal number, location and capacity. Line status for rail modes. Collected around 1 Jan 2027 UTC | Rail stations and a bus sample. Names and capacity can change over time. The API collection postdates the trip window. Historic inventory is unavailable. The collection timestamp is local retrieval time, not an incident start. Cached responses may predate collection. |
| [England and Wales bank holidays](https://www.gov.uk/bank-holidays.json) | GOV.UK JSON calendar for matching history and forecast dates | [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Calendar bank holidays include substitute dates. No London event calendar. |
| [Open-Meteo Historical Weather](https://open-meteo.com/en/docs/historical-weather-api) | Daily mean temperature (°C) and precipitation (mm), Europe/London, 51.5074° N 0.1278° W over the cycling window | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Gridded reanalysis at one London point. Values joined to hire dates and grouped into wet and dry days. No station-level weather or future weather supplied. |
| [UK-GeoJSON](https://github.com/martinjc/UK-GeoJSON) | ONS generalised 2013 local authority districts for England, select E09 codes | ONS open geography under OGL. Contains National Statistics data © Crown copyright and database right 2013. Contains OS data © Crown copyright and database right 2013. Point-in-polygon assignment is approximate near borders. Unmatched and out-of-area locations remain unassigned. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Standard online browser tiles, London viewport | © OpenStreetMap contributors, ODbL for underlying data. Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/). A high-traffic deployment needs an appropriate tile service. |

The exact URLs, extract list and column names are in [ingest.py](../pipelines/ingest.py). Public downloads worked without keys during this build. Endpoints, licensing terms and file vintages can change. For an audit of the published results, use the bundled aggregates instead of assuming later API responses are identical.

## Checks and transformations

```mermaid
flowchart TD
  Sources --> Download[Stream HTTP with retries and a temporary file]
  Download --> Raw[Local source cache]
  Raw --> Check[Check schema and parse timestamps]
  Check --> Profile[Reject invalid rows and deduplicate]
  Profile --> Partitions[Parquet per trip extract]
  Partitions --> Facts[Cross-file validation and aggregation]
  Facts --> Warehousing[Load facts in a single transaction]
  Facts --> Quality[Quality tables and UI]
```

* Group journeys by TfL travel date. For station facts use the pair of name and day. Negative counts are invalid. Station names are normalised for punctuation, conjunctions and terminal suffixes. Matching prefers a single candidate with a compatible mode. The heuristic is not a certified station crosswalk. The public compressed arrays encode missing taps with −1 and omit those rows from SQL facts.
* Read cycle fields by name because their order varies. Parse London wall times to the minute and use recorded milliseconds for durations. Preserve positive long hires. Deduplicate by hire number. Of 4,121,185 input rows, three starts at midnight on 1 June were excluded. 2,191 retained trips exceed 24 hours. Mean duration is 20.19 minutes and median duration is 12.76 minutes.
* Count departures by start timestamp. Count inbound movements for the morning scenario by end timestamp. The full dataset is a cohort selected by start date. A return can occur after the last start date. Join numeric station numbers to numeric BikePoint TerminalName, preserving historical names in the analytical output. 763 of 809 dock IDs match locations.
* Validation checks coordinate ranges, calendar continuity, aggregate consistency and model window length. The quality screen's missing percentage is the share of rows missing at least one selected field. Duplicates and rejected rows are disjoint. The bundled quality figures cover the three principal fact feeds.

The London Datastore period series and Department for Transport daily transport indices were inspected as alternatives. Financial periods and relative indices cannot replace the daily absolute counts needed for this forecast. TfL's Network Demand files provided the required grain. No invented passenger journeys, incident records, historical stock or operational savings are included.

Inter and Manrope are served locally via Fontsource under the SIL Open Font Licence. The frontend package manifest identifies the charting, mapping and icon dependencies.
