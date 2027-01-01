CREATE TABLE IF NOT EXISTS dim_date (
 day date PRIMARY KEY, holiday text,
 weekday smallint GENERATED ALWAYS AS (extract(isodow from day)::smallint) STORED
);
CREATE TABLE IF NOT EXISTS fact_demand (
 day date PRIMARY KEY REFERENCES dim_date,
 tube integer NOT NULL CHECK(tube>=0), bus integer NOT NULL CHECK(bus>=0)
);
CREATE TABLE IF NOT EXISTS dim_station (
 name text PRIMARY KEY, stop_id text, borough text, lines text[], lat float, lon float,
 CHECK(lat BETWEEN 50 AND 53 AND lon BETWEEN -2 AND 2)
);
CREATE TABLE IF NOT EXISTS fact_footfall (
 station text REFERENCES dim_station, day date REFERENCES dim_date, entries integer NOT NULL CHECK(entries>=0),
 exits integer NOT NULL CHECK(exits>=0), PRIMARY KEY(station,day)
);
CREATE INDEX IF NOT EXISTS foot_by_day ON fact_footfall(day,entries DESC);
CREATE TABLE IF NOT EXISTS dim_dock (
 id integer PRIMARY KEY, name text NOT NULL, borough text, lat float, lon float, capacity integer,
 starts int NOT NULL, returns int NOT NULL, departures_am numeric, arrivals_am numeric, pagerank numeric
);
CREATE TABLE IF NOT EXISTS fact_dock_hour (
 dock integer REFERENCES dim_dock, weekday smallint CHECK(weekday BETWEEN 1 AND 7),
 hour smallint CHECK(hour BETWEEN 0 AND 23), hires int CHECK(hires>=0), PRIMARY KEY(dock,weekday,hour)
);
CREATE TABLE IF NOT EXISTS fact_cycle_day (
 day date PRIMARY KEY REFERENCES dim_date, hires int CHECK(hires>=0), rain_mm numeric, temp_c numeric
);
CREATE TABLE IF NOT EXISTS fact_top_od (
 origin int REFERENCES dim_dock, destination int REFERENCES dim_dock, rides int CHECK(rides>0), PRIMARY KEY(origin,destination)
);
CREATE TABLE IF NOT EXISTS fact_forecast (
 series text, day date, prediction int, low int, high int, model text, PRIMARY KEY(series,day),
 CHECK(0<=low AND low<=prediction AND prediction<=high)
);
CREATE TABLE IF NOT EXISTS status_log (
 observed timestamptz, line text, mode text, status text, reason text, code int, PRIMARY KEY(observed,line,status,reason)
);
CREATE TABLE IF NOT EXISTS snapshots (name text PRIMARY KEY, payload bytea NOT NULL);
CREATE OR REPLACE VIEW v_daily AS
 SELECT day,weekday,holiday,tube,bus,tube+bus journeys FROM fact_demand JOIN dim_date USING(day);
CREATE OR REPLACE VIEW v_station AS
 SELECT f.*,s.borough,s.lat,s.lon FROM fact_footfall f JOIN dim_station s ON f.station=s.name;
CREATE MATERIALIZED VIEW IF NOT EXISTS monthly_station AS
 SELECT date_trunc('month',day)::date AS month,station,sum(entries) entries,sum(exits) exits,count(*) days
 FROM fact_footfall GROUP BY 1,2 WITH NO DATA;
CREATE UNIQUE INDEX IF NOT EXISTS month_station_idx ON monthly_station(month,station);
