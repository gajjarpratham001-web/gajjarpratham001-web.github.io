-- 01 Which weeks carried the most journeys? Exclude partial weeks.
SELECT date_trunc('week',day) wk,sum(journeys) total FROM v_daily GROUP BY 1 HAVING count(*)=7 ORDER BY 2 DESC LIMIT 10;

-- 02 How did volumes change against the same weekday a week earlier?
WITH base AS (SELECT day,journeys,lag(journeys,7) OVER(ORDER BY day) prior FROM v_daily)
SELECT *,round(100.0*(journeys-prior)/nullif(prior,0),2) pct FROM base ORDER BY day DESC;

-- 03 What is the underlying four-week trend?
SELECT day,journeys,avg(journeys) OVER(ORDER BY day ROWS BETWEEN 27 PRECEDING AND CURRENT ROW) trend FROM v_daily;

-- 04 Which weekdays have the highest upper-tail demand?
SELECT weekday,percentile_cont(.95) WITHIN GROUP(ORDER BY journeys) p95 FROM v_daily WHERE holiday IS NULL GROUP BY weekday ORDER BY p95 DESC;

-- 05 How does the bus share change on public holidays?
SELECT holiday IS NOT NULL AS bank_holiday,weekday,sum(bus)::numeric/nullif(sum(journeys),0) share FROM v_daily GROUP BY 1,2 ORDER BY 2,1;

-- 06 How does travel rebound after a holiday?
WITH adjacent AS (SELECT day,holiday,journeys,lead(journeys) OVER(ORDER BY day) tomorrow FROM v_daily)
SELECT * FROM adjacent WHERE holiday IS NOT NULL;

-- 07 Which stations lead in each month by recorded entries?
WITH r AS (SELECT *,rank() OVER(PARTITION BY month ORDER BY entries DESC) position FROM monthly_station)
SELECT * FROM r WHERE position<=5 ORDER BY month DESC,position;

-- 08 Which station had the largest one-day flow asymmetry?
SELECT station,day,entries-exits net FROM fact_footfall ORDER BY abs(entries-exits) DESC LIMIT 25;

-- 09 Which matched stations account for half of all mapped entry taps?
WITH totals AS (SELECT station,sum(entries) n FROM v_station WHERE lat IS NOT NULL GROUP BY station),
shares AS (SELECT *,sum(n) OVER(ORDER BY n DESC,station) running,sum(n) OVER() total FROM totals)
SELECT * FROM shares WHERE running-n<total*.5 ORDER BY n DESC;

-- 10 What share of recorded entries have no assigned borough?
SELECT sum(entries) FILTER(WHERE borough IS NULL OR borough='Unassigned')::numeric/sum(entries) AS missing_share FROM v_station;

-- 11 Which borough has the most weekend activity per reporting station-day?
SELECT borough,avg(entries) mean_entries,count(*) sample FROM v_station JOIN dim_date USING(day) WHERE weekday>=6 AND borough IS NOT NULL GROUP BY 1 ORDER BY 2 DESC;

-- 12 Where have reporting days been lost?
SELECT station,count(*) AS observed_days,(SELECT count(*) FROM fact_demand)-count(*) missing_days FROM fact_footfall GROUP BY station ORDER BY 3 DESC;

-- 13 How does comparable monthly activity change year over year?
SELECT a.station,a.month,a.entries/a.days AS daily,b.entries/b.days AS year_ago FROM monthly_station a JOIN monthly_station b
ON a.station=b.station AND a.month=b.month+interval '1 year' WHERE a.days>=25 AND b.days>=25;

-- 14 Which hour should cycle operations staff review first each day?
WITH sums AS (SELECT weekday,hour,sum(hires) n FROM fact_dock_hour GROUP BY 1,2),
peaks AS (SELECT *,row_number() OVER(PARTITION BY weekday ORDER BY n DESC,hour) pos FROM sums)
SELECT * FROM peaks WHERE pos=1 ORDER BY weekday;

-- 15 Where are weekday starts concentrated before work?
SELECT d.name,sum(hires) hires FROM fact_dock_hour h JOIN dim_dock d ON d.id=h.dock WHERE weekday<6 AND hour BETWEEN 7 AND 9 GROUP BY d.id ORDER BY hires DESC LIMIT 20;

-- 16 Which docks have the largest accumulated imbalance?
SELECT name,returns-starts net,capacity FROM dim_dock ORDER BY abs(returns-starts) DESC LIMIT 20;

-- 17 What are the busiest directed connections between distinct docks?
SELECT a.name origin,b.name destination,o.rides FROM fact_top_od o JOIN dim_dock a ON o.origin=a.id JOIN dim_dock b ON o.destination=b.id WHERE a.id<>b.id ORDER BY rides DESC LIMIT 25;

-- 18 Which retained connections have the most unbalanced reverse flows?
SELECT a.origin,a.destination,a.rides-b.rides net FROM fact_top_od a JOIN fact_top_od b ON a.origin=b.destination AND a.destination=b.origin WHERE a.rides>b.rides ORDER BY net DESC;

-- 19 How many of the retained rides return to their origin?
SELECT sum(rides) FILTER(WHERE origin=destination) loops,sum(rides) retained FROM fact_top_od;

-- 20 Which docks draw the most network influence relative to departures?
SELECT name,starts,pagerank,rank() OVER(ORDER BY starts DESC)-rank() OVER(ORDER BY pagerank DESC) rank_gain FROM dim_dock ORDER BY rank_gain DESC;

-- 21 How do mean cycle hires vary by rainfall and weekend?
SELECT rain_mm>=1 wet,weekday>=6 weekend,avg(hires),count(*) FROM fact_cycle_day JOIN dim_date USING(day) GROUP BY 1,2;

-- 22 How strongly do daily hires and temperatures move together by month?
SELECT date_trunc('month',day) AS month,corr(hires,temp_c),count(*) FROM fact_cycle_day GROUP BY 1 ORDER BY 1;

-- 23 Which modes moved together with cycling over the common observation window?
SELECT corr(tube,hires) tube_r,corr(bus,hires) bus_r FROM fact_cycle_day JOIN v_daily USING(day);

-- 24 Which docks might run out by 10am with 35 percent opening inventory?
SELECT name,round(departures_am-arrivals_am)-round(.35*capacity) shortfall FROM dim_dock WHERE capacity>0 AND round(departures_am-arrivals_am)>round(.35*capacity) ORDER BY 2 DESC;

-- 25 What day carries the largest forecast load per series?
SELECT DISTINCT ON(series) series,day,prediction,low,high FROM fact_forecast ORDER BY series,prediction DESC;

-- 26 Are the direct total forecast and the two separate models coherent?
SELECT day,sum(prediction) FILTER(WHERE series='Combined')-sum(prediction) FILTER(WHERE series IN ('Tube','Bus')) gap FROM fact_forecast WHERE series<>'Cycles' GROUP BY day;

-- 27 Which lines have the highest share of snapshots with a service warning?
SELECT line,count(DISTINCT observed) samples,count(DISTINCT observed) FILTER(WHERE code<>10)::numeric/count(DISTINCT observed) warning_share FROM status_log GROUP BY line ORDER BY 3 DESC;
