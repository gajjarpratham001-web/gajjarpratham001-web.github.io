-- 01 National activity by month. Check the all-provider total before benchmarking.
SELECT MonthStart,SUM(Attend) visits,SUM(Admit) admissions FROM dbo.AE GROUP BY MonthStart ORDER BY 1;
-- 02 Attendance growth. Compare only months exactly one year apart.
SELECT TOP 20 a.Code,a.MonthStart,a.Attend-b.Attend AS rise FROM dbo.AE a JOIN dbo.AE b ON a.Code=b.Code AND a.MonthStart=DATEADD(year,1,b.MonthStart) ORDER BY rise DESC;
-- 03 Historic 95% reference. Find sustained shortfalls among major-volume providers.
SELECT Code,YEAR(MonthStart) yr,COUNT(*) below_reference FROM dbo.vMonthly WHERE Performance<95 AND Attend>=10000 GROUP BY Code,YEAR(MonthStart) HAVING COUNT(*)>=9;
-- 04 Regional winter demand. Rank winter months by daily rate.
SELECT Region,MonthStart,Attend*1.0/DAY(EOMONTH(MonthStart)) daily_rate,DENSE_RANK() OVER(PARTITION BY MonthStart ORDER BY Attend DESC) position FROM dbo.vRegion WHERE MONTH(MonthStart) IN (12,1,2);
-- 05 Performance movement. Report declines in percentage points for consecutive months.
WITH x AS (SELECT *,LAG(Performance) OVER(PARTITION BY Code ORDER BY MonthStart) prior_rate,LAG(MonthStart) OVER(PARTITION BY Code ORDER BY MonthStart) prior_month FROM dbo.vMonthly) SELECT Code,MonthStart,Performance-prior_rate AS pp FROM x WHERE Performance<prior_rate AND DATEDIFF(month,prior_month,MonthStart)=1;
-- 06 Admissions over a rolling year. Require twelve contiguous returns.
WITH x AS (SELECT Code,MonthStart,SUM(Admit) OVER(PARTITION BY Code ORDER BY MonthStart ROWS BETWEEN 11 PRECEDING AND CURRENT ROW) n,LAG(MonthStart,11) OVER(PARTITION BY Code ORDER BY MonthStart) first_m FROM dbo.AE) SELECT * FROM x WHERE DATEDIFF(month,first_m,MonthStart)=11;
-- 07 Occupancy ranking among providers averaging at least 100 open beds.
SELECT QuarterEndMonth,Code,Occupancy,RANK() OVER(PARTITION BY QuarterEndMonth ORDER BY Occupancy DESC) position FROM dbo.vCapacity WHERE Available>=100;
-- 08 Which providers show repeated high analytical pressure in a year?
SELECT Code,YEAR(MonthStart) yr,COUNT(*) high_months FROM dbo.AE WHERE Pressure>=50 GROUP BY Code,YEAR(MonthStart) HAVING COUNT(*)>=6;
-- 09 How does performance compare with the regional peer median for similar volumes?
SELECT Code,Region,MonthStart,Performance,PERCENTILE_CONT(0.5) WITHIN GROUP(ORDER BY Performance) OVER(PARTITION BY Region,MonthStart,Attend/10000) median_peer FROM dbo.vMonthly WHERE Attend>=5000 AND Performance IS NOT NULL;
-- 10 Which months were high relative to the same calendar month?
SELECT TOP 12 MonthStart,Attend,Attend-AVG(Attend) OVER(PARTITION BY MONTH(MonthStart)) excess FROM (SELECT MonthStart,SUM(Attend) Attend FROM dbo.AE GROUP BY MonthStart) a ORDER BY excess DESC;
-- 11 Occupancy beside four-hour performance. Match complete provider quarters.
WITH q AS (SELECT Code,DATEFROMPARTS(YEAR(MonthStart),DATEPART(quarter,MonthStart)*3,1) qend,100.0*SUM(Within4)/NULLIF(SUM(Within4+Over4),0) rate FROM dbo.AE GROUP BY Code,YEAR(MonthStart),DATEPART(quarter,MonthStart) HAVING COUNT(Within4)=3) SELECT q.*,b.Occupancy FROM q JOIN dbo.vCapacity b ON q.Code=b.Code AND q.qend=b.QuarterEndMonth;
-- 12 How much activity has timing information in each period?
SELECT MonthStart,SUM(Attend) total,SUM(Within4+Over4) timed,100.0*SUM(Within4+Over4)/NULLIF(SUM(Attend),0) covered FROM dbo.AE GROUP BY MonthStart;
-- 13 Which providers account for most waits over four hours?
SELECT MonthStart,Code,Over4,100.0*Over4/NULLIF(SUM(Over4) OVER(PARTITION BY MonthStart),0) share FROM dbo.AE WHERE Over4 IS NOT NULL;
-- 14 Next-month recovery after a lower performance month.
WITH x AS (SELECT Code,MonthStart,Performance,LEAD(Performance) OVER(PARTITION BY Code ORDER BY MonthStart) following_rate,LEAD(MonthStart) OVER(PARTITION BY Code ORDER BY MonthStart) following_date FROM dbo.vMonthly) SELECT * FROM x WHERE Performance<75 AND DATEDIFF(month,MonthStart,following_date)=1;
-- 15 Department mix. Compare valid weighted rates by department.
SELECT MonthStart,Dept,SUM(Attend) volume,100.0*SUM(Within4)/NULLIF(SUM(Within4+Over4),0) rate FROM dbo.Department GROUP BY MonthStart,Dept;
-- 16 Where is the type 1 share changing?
WITH g AS (SELECT MonthStart,SUM(CASE WHEN Dept=1 THEN Attend ELSE 0 END)*100.0/NULLIF(SUM(Attend),0) share FROM dbo.Department GROUP BY MonthStart) SELECT *,share-LAG(share,12) OVER(ORDER BY MonthStart) yoy_pp FROM g;
-- 17 Separate A&E-origin and other emergency admissions.
SELECT MonthStart,SUM(Via) from_ae,SUM(Other) outside_ae,SUM(Admit) reported FROM dbo.AE GROUP BY MonthStart;
-- 18 Which regions have the highest share of long post-decision waits among waits over four hours?
SELECT Region,MonthStart,100.0*SUM(Dta12)/NULLIF(SUM(Dta4),0) rate FROM dbo.AE GROUP BY Region,MonthStart;
-- 19 Which high-volume providers have the most volatile attendance by calendar year?
SELECT Code,YEAR(MonthStart) yr,STDEV(DailyMean)/NULLIF(AVG(DailyMean),0) relative_sd FROM dbo.vMonthly GROUP BY Code,YEAR(MonthStart) HAVING COUNT(*)=12 AND AVG(Attend)>10000;
-- 20 Top three busiest providers per region and month.
WITH x AS (SELECT Region,MonthStart,Code,Attend,ROW_NUMBER() OVER(PARTITION BY Region,MonthStart ORDER BY Attend DESC,Code) pos FROM dbo.AE) SELECT * FROM x WHERE pos<=3;
-- 21 What is the regional monthly rolling daily demand trend?
SELECT Region,MonthStart,AVG(Attend*1.0/DAY(EOMONTH(MonthStart))) OVER(PARTITION BY Region ORDER BY MonthStart ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) mean_rate FROM dbo.vRegion WHERE MonthStart>='20190401';
-- 22 What are year-to-date admissions by region?
SELECT Region,MonthStart,SUM(Admit) OVER(PARTITION BY Region,YEAR(MonthStart) ORDER BY MonthStart) running_total FROM dbo.vRegion;
-- 23 How many reporting organisations are missing a month between returns?
WITH x AS (SELECT Code,MonthStart,LAG(MonthStart) OVER(PARTITION BY Code ORDER BY MonthStart) prior_m FROM dbo.AE) SELECT *,DATEDIFF(month,prior_m,MonthStart)-1 gap FROM x WHERE DATEDIFF(month,prior_m,MonthStart)>1;
-- 24 Which codes have more than one published name? Review before long-term comparison.
SELECT Code,COUNT(DISTINCT ReportedName) names_seen FROM dbo.AE GROUP BY Code HAVING COUNT(DISTINCT ReportedName)>1;
-- 25 Acute occupancy by region. Use summed bed days.
SELECT Region,QuarterEndMonth,SUM(AcuteUsed*QuarterDays)/NULLIF(SUM(AcuteOpen*QuarterDays),0) rate FROM dbo.vCapacity GROUP BY Region,QuarterEndMonth;
-- 26 Which sectors account for the most available overnight bed days?
SELECT QuarterEndMonth,SUM(MaternityOpen*QuarterDays) maternity,SUM(MentalOpen*QuarterDays) mental,SUM(AcuteOpen*QuarterDays) acute FROM dbo.vCapacity GROUP BY QuarterEndMonth;
-- 27 How has average acute bed availability changed over a year?
SELECT a.Code,a.QuarterEndMonth,a.AcuteOpen-b.AcuteOpen delta FROM dbo.Beds a JOIN dbo.Beds b ON a.Code=b.Code AND a.QuarterEndMonth=DATEADD(year,1,b.QuarterEndMonth);
-- 28 Which providers sustained occupancy above the exploratory 90% reference?
SELECT Code,YEAR(QuarterEndMonth) yr,COUNT(*) quarters FROM dbo.vCapacity WHERE Occupancy>90 GROUP BY Code,YEAR(QuarterEndMonth) HAVING COUNT(*)>=3;
-- 29 Estimate average unoccupied beds, excluding invalid returns.
SELECT QuarterEndMonth,SUM(Available-Occupied) unused FROM dbo.Beds WHERE Occupied BETWEEN 0 AND Available GROUP BY QuarterEndMonth;
-- 30 Which complete quarters saw rising admissions and falling open beds?
WITH q AS (SELECT Code,YEAR(MonthStart) yr,DATEPART(quarter,MonthStart) qtr,SUM(Admit) n FROM dbo.AE GROUP BY Code,YEAR(MonthStart),DATEPART(quarter,MonthStart) HAVING COUNT(*)=3), c AS (SELECT q.*,b.Available,LAG(n) OVER(PARTITION BY q.Code ORDER BY b.QuarterEndMonth) pn,LAG(Available) OVER(PARTITION BY q.Code ORDER BY b.QuarterEndMonth) pa FROM q JOIN dbo.Beds b ON b.Code=q.Code AND YEAR(b.QuarterEndMonth)=yr AND DATEPART(quarter,b.QuarterEndMonth)=qtr) SELECT * FROM c WHERE n>pn AND Available<pa;
-- 31 Which forecast month has the highest predicted network demand?
SELECT TOP 1 MonthStart,Estimate,LowerBound,UpperBound FROM dbo.Outlook WHERE ScopeName='England' AND Metric='Attendances' ORDER BY Estimate DESC;
-- 32 How wide are national forecast bands relative to the estimate?
SELECT Metric,MonthStart,100*(UpperBound-LowerBound)/NULLIF(Estimate,0) width_pct FROM dbo.Outlook WHERE ScopeName='England';
-- 33 What is the projected change for reporting providers against the previous year?
SELECT f.ScopeName,f.MonthStart,f.Estimate-a.Attend change FROM dbo.Outlook f JOIN dbo.AE a ON a.Code=f.ScopeName AND DATEADD(year,1,a.MonthStart)=f.MonthStart WHERE f.Metric='Attendances';
-- 34 Which signals warrant investigation most often?
SELECT Metric,Severity,COUNT(*) flags FROM dbo.ExceptionLog GROUP BY Metric,Severity;
-- 35 Which busy providers had unusual volumes and high pressure at once?
SELECT e.ScopeName,e.MonthStart,e.ZScore,a.Pressure FROM dbo.ExceptionLog e JOIN dbo.AE a ON e.ScopeName=a.Code AND a.MonthStart=e.MonthStart WHERE e.Metric='attend' AND a.Attend>=5000 AND a.Pressure>=50;
-- 36 Which dates had the largest fraction of known handovers exceeding 60 minutes?
SELECT TOP 7 ReportDate,100.0*Over60/NULLIF(Known,0) fraction_pct,Handovers-Known unknown_time FROM dbo.DailySnapshot ORDER BY fraction_pct DESC;
-- 37 Compare acute critical care use with reported diverts at daily grain.
SELECT ReportDate,100.0*CriticalUsed/NULLIF(CriticalOpen,0) critical_pct,Diverts FROM dbo.DailySnapshot ORDER BY ReportDate;
