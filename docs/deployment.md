# Running and rebuilding LondonPulse

## Seeded stack

Use Docker Compose v2, Python 3 for password generation and a new checkout of the **londonpulse** branch. The main branch is the portfolio. Run commands from the source branch root.

```bash
test -f .env || python3 -c 'import secrets;print("POSTGRES_PASSWORD="+secrets.token_hex(24))' > .env
docker compose config -q
docker compose up --build -d
docker compose ps
curl -f http://localhost:8590/health
```

Open http://localhost:5173 and http://localhost:8590/docs. Give the initial database load time to finish. Stop with `docker compose down`. The named volume preserves status history. Set PGPORT, WEB_PORT and API_PORT to adjust host ports. Use a URL-safe random password. Keep .env private and outside all commits.

The API container installs only serving dependencies. It loads the snapshots on each start and refreshes the analytical tables in the dedicated pulse database. Use the full Python installation below for retraining. The web container serves the production build and proxies API requests on the private Compose network.

## Development and data refresh

Prerequisites are Python 3.12, Node 24, npm and PostgreSQL 16. Start only the database if running both application processes on the host. Generate .env as above.

```bash
docker compose up -d db
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
. ./.env
export DATABASE_URL="postgresql+psycopg://postgres:${POSTGRES_PASSWORD}@127.0.0.1:${PGPORT:-55432}/pulse"
python -m pipelines.load
python -m uvicorn backend.main:app --port 8590
```

In a second terminal run `cd frontend && npm ci && npm run dev`. Keep the API on port 8590 for Vite's development proxy. The database loader replaces project-specific tables, so use a dedicated database. Do not aim it at a shared production schema.

To rebuild from the public sources, activate the virtual environment, export DATABASE_URL and run the following sequence.

```bash
python -m pipelines.ingest
OPENBLAS_NUM_THREADS=1 python -m pipelines.build
python -m pipelines.load
```

Allow several GB of RAM and disk headroom for the full rebuild. Network access is required only for uncached data and package installation. The ingestion step checks for existing files and reuses per-file Parquet partitions. The build uses all validated records for network statistics, stores four local Joblib artefacts under models and regenerates compressed data under data/analytical. Large raw files, processed tables and model binaries stay outside Git. Rebuild the API image after changing its seed data.

## Scheduling

`scripts/refresh.sh` refreshes the mutable TfL, holiday and latest network files, recomputes the full analytical layer, and loads PostgreSQL. It leaves archived cycle extracts in cache. File lists and supported historical windows are explicit in pipelines/ingest.py. To extend them, also align the weather window, complete-day checks, UI dates and interpretation of the Monday scenario. A refresh is not a rolling live forecast service.

Run `python -m pipelines.status` after the initial warehouse load for a lighter status collection. It appends distinct observations to status_log. For example, configure a scheduler with a working directory, an activated Python environment and DATABASE_URL provided by the host. These sample cron entries are illustrative. No recurring public refresh is enabled.

```cron
# Example installation in /srv/LondonPulse with DATABASE_URL preconfigured
15 * * * * cd /srv/LondonPulse && .venv/bin/python -m pipelines.status
30 3 * * 1 cd /srv/LondonPulse && . .venv/bin/activate && sh scripts/refresh.sh
```

Avoid overlapping jobs. The status endpoint reads stored snapshots. The browser displays the latest bundled snapshot after a rebuild. Collection frequency does not measure incident counts or true durations.

## Verification

```bash
ruff check backend pipelines tests scripts
python -m pytest -q
(cd frontend && npm ci && npm run lint && npm test && npm run build)
python -m pip install playwright
python -m playwright install chromium
python scripts/browser_test.py http://localhost:5173/
```

Use a loaded database and DATABASE_URL to include integration tests. The browser suite needs a running app and the bundled study window. The transfer baseline and out-of-range test are specific to that release. The GitHub Actions workflow provisions PostgreSQL, loads the seed, and runs Python and frontend checks on pushes and pull requests to this source branch. The test database uses an ephemeral isolated runner.

## Static publication

With the API running on 8590 and frontend packages installed, run `sh scripts/pages.sh`. It builds with VITE_STATIC=true and freezes the HTTP bundles and five Parquet reports under frontend/dist/data. Test with `python -m http.server 5260 --directory frontend/dist`. Keep the .gz files as gzip bytes. The client also accepts responses decoded by a hosting layer.

The portfolio publishes main from its repository root through GitHub Pages. Copy only the contents of frontend/dist to LondonPulse/ in a separate main checkout. Review the changed files, retain unrelated portfolio assets and confirm the build before announcing the link. Never merge the source branch into main. Hash routing and relative asset URLs support the subdirectory without server rewrites.
