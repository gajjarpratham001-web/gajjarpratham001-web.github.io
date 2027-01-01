-- Dedicated database. Run through warehouse.py, which applies GO batches.
IF OBJECT_ID('dbo.Period') IS NULL
BEGIN
 CREATE TABLE dbo.Period (MonthStart date PRIMARY KEY, DaysInMonth AS DAY(EOMONTH(MonthStart)), CHECK(DAY(MonthStart)=1));
 CREATE TABLE dbo.Provider (Code varchar(10) PRIMARY KEY, LatestName nvarchar(300) NOT NULL,FirstReport date,LastReport date);
 CREATE TABLE dbo.Region (Region nvarchar(100) PRIMARY KEY);
 CREATE TABLE dbo.AE (
 MonthStart date REFERENCES dbo.Period,Code varchar(10) REFERENCES dbo.Provider,Region nvarchar(100) REFERENCES dbo.Region,ReportedName nvarchar(300) NOT NULL,
 Attend int NOT NULL CHECK(Attend>=0), Within4 int NULL,Over4 int NULL,Admit int,Via int,Other int,Dta4 int,Dta12 int,Pressure float,
 PRIMARY KEY(Code,MonthStart),CHECK(Within4>=0 AND Over4>=0 AND Within4+Over4<=Attend),CHECK(Dta4>=Dta12 AND Dta12>=0),CHECK(Pressure BETWEEN 0 AND 100));
 CREATE INDEX ix_month_region ON dbo.AE(MonthStart,Region) INCLUDE (Attend,Within4,Over4,Admit);
 CREATE TABLE dbo.Department (Code varchar(10),MonthStart date,Dept tinyint CHECK(Dept IN(1,2,3)),Attend int,Within4 int,Over4 int,PRIMARY KEY(Code,MonthStart,Dept),FOREIGN KEY(Code,MonthStart) REFERENCES dbo.AE);
 CREATE TABLE dbo.Beds (QuarterEndMonth date REFERENCES dbo.Period,Code varchar(10) REFERENCES dbo.Provider,Region nvarchar(100) REFERENCES dbo.Region,Available float,Occupied float,AcuteOpen float,AcuteUsed float,MaternityOpen float,MaternityUsed float,MentalOpen float,MentalUsed float,LearningOpen float,LearningUsed float, PRIMARY KEY(Code,QuarterEndMonth),CHECK(Available>=0 AND Occupied>=0 AND Occupied<=Available+0.001));
 CREATE INDEX ix_beds_period ON dbo.Beds(QuarterEndMonth,Region);
 CREATE TABLE dbo.Outlook (ScopeName nvarchar(100),Metric varchar(32),MonthStart date REFERENCES dbo.Period,Estimate float,LowerBound float,UpperBound float,Model varchar(50), PRIMARY KEY(ScopeName,Metric,MonthStart), CHECK(LowerBound>=0 AND LowerBound<=Estimate AND UpperBound>=Estimate));
 CREATE TABLE dbo.ExceptionLog(ScopeName nvarchar(100),MonthStart date REFERENCES dbo.Period,Metric varchar(30),Observed float,Expected float,ZScore float,Severity varchar(10),PRIMARY KEY(ScopeName,MonthStart,Metric));
 CREATE TABLE dbo.DailySnapshot(ReportDate date PRIMARY KEY,Known int,Over60 int,Handovers int,CriticalOpen int,CriticalUsed int,Diverts int);
 CREATE TABLE dbo.ReleaseLog(Sha256 char(64) PRIMARY KEY,SourceURL nvarchar(1000),Retrieved datetimeoffset,ReportingPeriod varchar(20));
END
GO
CREATE OR ALTER VIEW dbo.vMonthly AS
 SELECT MonthStart,Region,Code,ReportedName,Attend,Within4,Over4,Admit,Via,Other,Dta4,Dta12,Pressure,
 100.0*Within4/NULLIF(Within4+Over4,0) AS Performance,1.0*Attend/DAY(EOMONTH(MonthStart)) AS DailyMean
 FROM dbo.AE
GO
CREATE OR ALTER VIEW dbo.vRegion AS
 SELECT MonthStart,Region,SUM(Attend) AS Attend,SUM(Admit) AS Admit,100.0*SUM(Within4)/NULLIF(SUM(Within4+Over4),0) AS Performance,COUNT(*) AS Providers
 FROM dbo.AE GROUP BY MonthStart,Region
GO
CREATE OR ALTER VIEW dbo.vCapacity AS
 SELECT *,100.0*Occupied/NULLIF(Available,0) AS Occupancy,DATEDIFF(day,DATEADD(month,-2,QuarterEndMonth),DATEADD(month,1,QuarterEndMonth)) AS QuarterDays FROM dbo.Beds
GO
CREATE OR ALTER PROCEDURE dbo.ProviderReview @Code varchar(10),@From date AS
 SELECT * FROM dbo.vMonthly WHERE Code=@Code AND MonthStart>=@From ORDER BY MonthStart
GO
CREATE OR ALTER PROCEDURE dbo.RefreshMonth @MonthStart date AS
BEGIN
 SET XACT_ABORT ON;
 IF OBJECT_ID('tempdb..#AE') IS NULL OR NOT EXISTS(SELECT 1 FROM #AE WHERE MonthStart=@MonthStart) THROW 51000,'Missing staged data',1;
 DELETE FROM dbo.Department WHERE MonthStart=@MonthStart;
 DELETE FROM dbo.AE WHERE MonthStart=@MonthStart;
 INSERT INTO dbo.AE SELECT * FROM #AE WHERE MonthStart=@MonthStart;
 INSERT INTO dbo.Department SELECT * FROM #Department WHERE MonthStart=@MonthStart;
END
GO
IF OBJECT_ID('dbo.Backtest') IS NULL
 CREATE TABLE dbo.Backtest(MonthStart date REFERENCES dbo.Period,Metric varchar(32),Observed float,Prediction float,SeasonalBaseline float,Method varchar(50),PRIMARY KEY(MonthStart,Metric));
GO
CREATE OR ALTER VIEW dbo.vDepartment AS
 SELECT d.MonthStart,d.Code,a.Region,d.Dept,d.Attend,d.Within4,d.Over4 FROM dbo.Department d
 JOIN dbo.AE a ON d.Code=a.Code AND d.MonthStart=a.MonthStart
GO
CREATE OR ALTER VIEW dbo.vMonth AS
 SELECT MonthStart,DaysInMonth,YEAR(MonthStart) AS CalendarYear,MONTH(MonthStart) AS MonthNumber,CONVERT(char(7),MonthStart,126) AS YearMonth, YEAR(DATEADD(month,-3,MonthStart)) AS FiscalStartYear FROM dbo.Period
