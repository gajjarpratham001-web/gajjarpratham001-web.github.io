# API reference

With the stack running, open [Swagger UI](http://localhost:8590/docs) or [OpenAPI JSON](http://localhost:8590/openapi.json). Dates use ISO local travel days. Retrieval timestamps use UTC. Direct HTTP examples assume port 8590. The frontend proxy prefixes API calls with /api.

| Method | Route | Result |
|---|---|---|
| GET | /health | Checks that both snapshot bundles exist |
| GET | /overview | Observed date bounds and journey aggregates |
| GET | /demand?start=2026-01-01&end=2026-01-31 | Inclusive date filter, offset and limit up to 2,000 |
| GET | /stations | Offset and limit up to 500 |
| GET | /stations/Waterloo | Daily station records for the exact source name |
| GET | /geography | Infrastructure coordinates and line memberships |
| GET | /peaks | Cycle departures by weekday and hour |
| GET | /forecasts?series=Tube | Seven days for Combined, Tube, Bus or Cycles |
| GET | /cycles and /cycles/forecast | Historical daily hire records and weekly outlook |
| GET | /network | Retained directed station pairs |
| GET | /disruptions | Up to 1,000 status records, latest first |
| GET | /anomalies and /quality | Flagged dates and validation summary |
| GET | /models | Fold metrics, held-out predictions, forecasts and forest importance |
| GET | /reports/v_daily?fmt=parquet | CSV by default or Parquet for allowed views and tables |
| GET | /bundle/pulse and /bundle/stations | Gzip-compressed JSON bytes, cached for five minutes |
| POST | /scenario | Weekly projection and resource requirement |
| POST | /redistribution | Morning transfer plan and estimated shortfall |

```bash
curl -s http://localhost:8590/overview
curl -s http://localhost:8590/scenario -H 'Content-Type: application/json' -d '{"series":"Bus","change":20,"loss":5,"unit":1000}'
curl -s http://localhost:8590/redistribution -H 'Content-Type: application/json' -d '{"fill":35,"radius":3,"budget":100,"capacity":0,"change":0}'
```

The React client uses the two warehouse-backed bundle endpoints, then filters in memory. Browser-side scenario and flow calculations keep the static edition interactive. The granular endpoints also support independent analytical clients. Invalid fields or reversed date ranges return 422, unknown stations return 404 and database failures return 503. Empty date ranges return an empty list. The local service has no user accounts and binds to loopback through Compose. Add authentication, rate limiting and transport security before exposing any service publicly.
