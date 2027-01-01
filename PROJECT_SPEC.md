# MASTER PROJECT PROMPT — NHS Insight

## 1. Project overview

Act as a senior Healthcare Data Analyst, Data Scientist, Business Intelligence Developer, Data Engineer, Software Architect and UI/UX Designer.

Build a complete, professional, end-to-end healthcare analytics and predictive intelligence platform named:

**NHS Insight – Healthcare Performance & Predictive Analytics**

Tagline: Turning Healthcare Data into Better Operational Decisions.

This project will be published on GitHub as a flagship portfolio project for Pratham Gajjar, an MSc Artificial Intelligence student at the University of East London targeting UK Data Analyst, Healthcare Data Analyst, Business Intelligence Analyst, Data Scientist, Performance Analyst and Analytics Engineer roles.

The project should be relevant to employers such as NHS organisations, healthcare consultancies, government departments, healthcare technology companies and public-sector analytics teams.

This must NOT be a basic academic dashboard, a collection of Jupyter notebooks or a simple exploratory data analysis project.

Build a realistic healthcare decision-support platform demonstrating how NHS management teams could use publicly available data to monitor performance, forecast healthcare demand, identify operational pressures, evaluate waiting times and explore resource allocation scenarios.

The project must focus on operational healthcare analytics, not clinical diagnosis or individual patient treatment recommendations.

The project is independently developed for educational and portfolio purposes and is not officially affiliated with the NHS.

## 2. Autonomous development instructions

You are responsible for developing the entire project from beginning to end.

- Inspect the current working directory and available development environment.
- Create the complete project structure.
- Research, verify and download genuine publicly available datasets.
- Install compatible dependencies where permitted.
- Build automated data engineering pipelines.
- Design and implement the SQL database.
- Perform exploratory and statistical analysis.
- Develop machine learning and forecasting models.
- Build the analytical dashboards and interactive application.
- Develop the Power BI reporting layer.
- Implement scenario simulation and explainable AI.
- Create automated reporting functionality.
- Execute the application and automated tests.
- Identify and resolve errors independently.
- Produce comprehensive technical documentation.
- Prepare the project for GitHub publication.

Create an implementation plan and maintain a progress checklist.

Save the project specifications and development instructions inside the repository so future Codex sessions can continue development without losing context.

Do not stop after generating a plan, basic prototype, project structure or demonstration notebook.

Continue implementation until all feasible requirements are completed and validated.

Make reasonable technical decisions independently. Only ask for user input when genuinely blocked by permissions, credentials or essential information.

Never fabricate healthcare statistics, dataset contents, model performance, completed functionality or screenshots.

## 3. Technology stack

Preserve the original project technology stack and extend it where necessary.

### Data processing and analytics

- Python
- Pandas
- NumPy
- SciPy
- OpenPyXL
- PyArrow
- SQL
- Microsoft SQL Server
- T-SQL
- SQLAlchemy

### Machine learning and statistical analysis

- Scikit-learn
- XGBoost
- Statsmodels
- SHAP
- Joblib
- Optuna, where beneficial

### Business intelligence

- Microsoft Power BI
- DAX
- Power Query
- Dimensional data modelling
- SQL reporting views
- CSV and Parquet exports

### Interactive application

- Streamlit
- Plotly
- FastAPI, where beneficial
- GeoPandas
- Folium or another suitable mapping library

### Optimisation and simulation

- SciPy Optimise
- PuLP or another suitable optimisation library
- Monte Carlo simulation
- Statistical uncertainty modelling

### Development and deployment

- Docker
- Docker Compose
- Git
- GitHub Actions
- Pytest
- Ruff
- Environment-based configuration
- Structured logging

Microsoft SQL Server and Power BI should remain central to the project's business intelligence architecture.

If SQL Server cannot run in the available development environment, provide a documented DuckDB-based local demonstration mode while retaining SQL Server schemas, T-SQL scripts and deployment instructions.

Do not silently replace the original SQL Server and Power BI requirements.

## 4. Real-world healthcare datasets

Use genuine publicly available healthcare statistics from England.

### Primary dataset: NHS England A&E Attendances and Emergency Admissions

Official source:

https://www.england.nhs.uk/statistics/statistical-work-areas/ae-waiting-times-and-activity/

Investigate and collect available historical monthly datasets covering:

- Total A&E attendances.
- Type 1 major emergency department attendances.
- Other supported A&E department categories.
- Attendances completed within four hours.
- Attendances exceeding four hours.
- Emergency admissions.
- Waiting times following a decision to admit.
- Reported waits exceeding relevant admission-wait thresholds.
- NHS provider organisations.
- National and regional totals where available.

Download multiple years of data, ideally from 2017 onwards or the longest sufficiently comparable period through the most recently available publication.

Verify actual dataset coverage rather than assuming every year is available in an identical format.

### Secondary dataset: NHS England Bed Availability and Occupancy

Official source:

https://www.england.nhs.uk/statistics/statistical-work-areas/bed-availability-and-occupancy/

Investigate:

- Available hospital beds.
- Occupied hospital beds.
- General and acute beds.
- Critical care beds.
- Bed occupancy rates.
- Seasonal capacity changes.
- Relevant specialty-level statistics.

Use these datasets to investigate hospital capacity and operational pressure.

### Secondary dataset: Urgent and Emergency Care Daily Situation Reports

Official source:

https://www.england.nhs.uk/statistics/statistical-work-areas/uec-sitrep/

Investigate available data covering:

- Ambulance handover delays.
- Hospital bed availability.
- Emergency care pressures.
- A&E closures and diverts.
- Length-of-stay indicators.
- Seasonal operational pressures.

Respect differences in publication frequency, reporting coverage and validation quality.

### Additional datasets

Where appropriate, investigate:

- NHS Organisation Data Service organisation identifiers.
- NHS trust geographical information.
- Integrated Care Board and NHS regional boundaries.
- Office for National Statistics population estimates.
- ONS geographical boundary datasets.
- Historical weather data.
- UK bank holidays.
- Publicly available NHS workforce statistics.
- Referral to Treatment waiting-list statistics as an optional extension.

Do not force unrelated datasets into the project merely to increase its complexity.

Verify the licence, publication date, geographical coverage, reporting frequency, schema and accessibility of every source.

Create a complete data catalogue.

Use only publicly available aggregate or appropriately anonymised statistics. Do not collect identifiable patient information.

Never represent England-only NHS statistics as covering the entire United Kingdom.

## 5. Automated data engineering pipeline

Develop a professional, reproducible ETL pipeline.

The pipeline must support:

- Automatic discovery of relevant historical publications.
- Downloading CSV, XLS and XLSX files.
- Raw file storage.
- File checksums.
- Publication and revision tracking.
- Schema detection.
- Column-name standardisation.
- Data type conversion.
- Missing-value analysis.
- Duplicate identification.
- NHS organisation code standardisation.
- Date and reporting-period normalisation.
- Historical trust merger and restructuring handling.
- Dataset validation.
- Database ingestion.
- Incremental updates.
- Data freshness monitoring.
- Error handling and logging.

Historical NHS datasets may contain inconsistent column names, additional header rows, changes in reporting definitions and different spreadsheet formats.

Build reusable ingestion adapters rather than manually editing each downloaded dataset.

Retain original source files separately from transformed data.

Create a quarantine mechanism for rejected or invalid records.

Never convert missing, suppressed or non-reported values into genuine zero values without justification.

Ensure rerunning the pipeline does not unnecessarily duplicate records.

Generate a data quality report containing:

- Total downloaded files.
- Source publication dates.
- Number of processed records.
- Missing-value percentages.
- Duplicate records.
- Rejected records.
- Available reporting periods.
- Trust-level reporting completeness.
- Schema changes.
- Validation failures.

Provide commands to refresh the datasets when new monthly statistics become available.

## 6. SQL Server database architecture

Design a professional dimensional data warehouse using Microsoft SQL Server.

Potential dimension tables:

- dim_date
- dim_reporting_period
- dim_nhs_trust
- dim_region
- dim_organisation
- dim_department_type
- dim_specialty
- dim_geography
- dim_data_source

Potential fact tables:

- fact_ae_attendances
- fact_waiting_time_performance
- fact_emergency_admissions
- fact_bed_capacity
- fact_ambulance_handovers
- fact_operational_pressure
- fact_workforce
- fact_demand_forecasts
- fact_anomalies
- fact_scenario_results

Adapt the schema to match the actual available datasets and their reporting granularity.

Implement:

- Primary keys.
- Foreign keys.
- Appropriate data types.
- Unique constraints.
- Indexes.
- Analytical SQL views.
- Stored procedures where beneficial.
- Data quality constraints.
- Database migrations.
- Historical organisation tracking.
- Incremental ingestion procedures.
- Query optimisation.

Define the grain of every fact table.

Avoid double counting when national totals, provider totals and department-level records appear in the same publication.

Do not directly join datasets with incompatible time periods or organisational boundaries without an explicit documented mapping or aggregation strategy.

Create an entity relationship diagram and a complete database data dictionary.

## 7. Advanced SQL analytics

Create at least 35 meaningful, documented T-SQL analytical queries.

Demonstrate:

- Complex joins.
- Common Table Expressions.
- Recursive CTEs where justified.
- Window functions.
- ROW_NUMBER.
- RANK and DENSE_RANK.
- LAG and LEAD.
- Rolling averages.
- Moving totals.
- Conditional aggregation.
- Percentile calculations.
- Period-over-period comparisons.
- Year-over-year growth.
- Regional benchmarking.
- Cohort comparisons.
- Trend detection.
- Stored procedures.
- Query execution analysis.

Each query must answer a realistic healthcare management question.

Example business questions:

1. Which trusts experienced the largest increase in emergency demand?
2. Which trusts consistently underperform against the selected four-hour performance benchmark?
3. Which NHS regions experience the highest winter demand?
4. Which trusts have experienced declining waiting-time performance?
5. How has emergency admission activity changed over time?
6. Which trusts have the greatest reported bed occupancy?
7. Which organisations have experienced sustained operational pressure?
8. How do comparable trusts perform relative to each other?
9. Which months experience unusually high emergency activity?
10. How does reported hospital capacity relate to waiting-time performance?

Include explanations of the business purpose and interpretation of each query.

Test the results against independently calculated Python aggregates and published totals where possible.

## 8. Feature 1 — Executive healthcare intelligence dashboard

Build an executive overview designed for NHS operational managers.

Include relevant KPIs based on verified datasets:

- Total A&E attendances.
- Emergency admissions.
- Four-hour A&E performance.
- Attendances exceeding four hours.
- Admission-wait breaches.
- Average daily A&E demand.
- Hospital bed occupancy.
- Available hospital beds.
- Month-over-month demand change.
- Year-over-year demand change.
- Forecast emergency demand.
- Number of reporting trusts.
- Number of trusts flagged for potential operational pressure.

Build interactive visualisations covering:

- Historical healthcare demand.
- Monthly A&E performance.
- Emergency admission trends.
- Regional performance.
- Trust benchmarking.
- Seasonal demand.
- Bed capacity and occupancy.
- Forecast demand.
- Data completeness.

Support filters for:

- Reporting period.
- NHS trust.
- NHS region.
- Department type.
- Available specialty categories.
- Performance benchmark.

Display dataset freshness, geographical coverage and metric definitions.

Every KPI must be calculated from real data or explicitly identified as a forecast or hypothetical scenario.

## 9. Feature 2 — NHS hospital trust benchmarking

Develop a comprehensive trust comparison and performance benchmarking module.

Allow users to compare NHS trusts using:

- A&E attendance volumes.
- Four-hour performance.
- Emergency admissions.
- Admission-wait delays.
- Historical performance trends.
- Seasonal demand.
- Bed occupancy.
- Reporting completeness.
- Demand volatility.

Implement:

- Interactive trust rankings.
- Peer-group comparisons.
- Top and bottom performers for individual metrics.
- Historical ranking changes.
- National and regional benchmarks.
- Percentile comparisons.
- Performance trend charts.
- Trust comparison radar charts where appropriate.
- Funnel plots or statistical control charts where justified.

Allow the user to select multiple trusts for side-by-side comparison.

Create dedicated trust profile pages displaying historical data, current published performance, forecasts and anomalies.

Adjust comparisons for meaningful differences in provider type and activity volume where possible.

Use minimum-volume and data-quality thresholds for rankings.

Do not suggest that operational metrics alone establish the overall quality of a hospital or clinical care.

## 10. Feature 3 — Four-hour A&E waiting-time analysis

This should be a central feature of NHS Insight.

Analyse the percentage of relevant A&E attendances completed within four hours.

Calculate:

- Four-hour performance percentage.
- Number of attendances exceeding four hours.
- Absolute and percentage-point performance changes.
- Distance from the selected benchmark.
- Historical performance.
- Regional performance.
- Trust-level performance.
- Seasonal variation.
- Department-type differences.

Verify official NHS metric definitions and relevant reporting methodology.

Support historical benchmarks, including the longstanding 95% four-hour standard where applicable, but do not misrepresent it as the current operational target for every reporting period.

Maintain a configurable benchmark table with effective dates, scope and source references.

Distinguish between:

- Time spent in A&E from arrival.
- Waiting time following a decision to admit.
- Other separately published emergency care waiting-time metrics.

Do not combine incompatible four-hour and twelve-hour measures.

Calculate aggregate percentages using valid summed numerators and denominators, rather than averaging trust percentages.

Account for missing performance submissions, including historical periods when some providers participated in alternative metric trials.

Include:

- Historical target achievement charts.
- Waiting-time heatmaps.
- Trust-level performance comparisons.
- Performance change indicators.
- Persistent underperformance alerts.
- Benchmark-gap analysis.

Do not infer actual mean or median patient waiting times from aggregate threshold counts.

## 11. Feature 4 — Emergency admission intelligence

Develop a dedicated emergency admissions analysis module.

Analyse:

- Monthly emergency admissions.
- Admission trends by trust.
- Regional admission patterns.
- Seasonal emergency admissions.
- Year-over-year growth.
- Admission volatility.
- Relationships with A&E attendance.
- Relationships with hospital capacity.
- Admission-wait delay trends.

Calculate admission conversion measures only when the numerator and denominator represent compatible patient activity.

Do not assume that all emergency admissions originate from A&E.

Create:

- Admission trend charts.
- Regional comparisons.
- Seasonal heatmaps.
- Trust-level rankings.
- Demand and capacity relationship charts.
- Historical growth indicators.
- Emergency admission forecasts.

Generate evidence-based operational insights.

## 12. Feature 5 — Seasonal healthcare demand prediction

Investigate seasonal healthcare demand across multiple years.

Analyse:

- Winter versus summer activity.
- Monthly demand patterns.
- Year-over-year winter pressures.
- Seasonal emergency admissions.
- Bank holiday effects at supported data granularity.
- Weather-related patterns where reliable compatible data exists.
- COVID-19 and other documented structural changes.

Implement:

- Seasonal decomposition.
- Trend decomposition.
- Rolling statistics.
- Seasonal demand indices.
- Historical winter-pressure comparisons.
- Demand volatility analysis.
- Change-point detection where appropriate.

Identify statistically supported seasonal patterns rather than relying on visual assumptions.

Use the results to support future operational planning.

Clearly distinguish historical correlations from established causal relationships.

## 13. Feature 6 — Machine learning demand forecasting

Build a professional forecasting system that predicts future healthcare demand.

Forecast:

- A&E attendances.
- Emergency admissions.
- Regional emergency demand.
- Trust-level demand where sufficient history exists.
- Bed occupancy where supported.
- Four-hour performance or breach rates where reliable forecasting is feasible.

Compare multiple forecasting methods:

- Historical mean baseline.
- Seasonal naive baseline.
- Moving average.
- Holt-Winters exponential smoothing.
- SARIMA or SARIMAX.
- Linear Regression.
- Random Forest.
- XGBoost.

Choose models appropriate to dataset size and granularity.

Perform feature engineering using:

- Month.
- Quarter.
- Season.
- Historical demand.
- Lagged observations.
- Rolling averages.
- Rolling standard deviation.
- Calendar variables.
- Number of days in the reporting month.
- Regional characteristics.
- Trust characteristics.
- Compatible historical external variables.

Use strictly chronological training, validation and test periods.

Apply rolling-origin time-series validation.

Prevent future-data leakage, including leakage through revised publications and contemporaneous indicators unavailable at forecast creation time.

Use pooled models across trusts where statistically appropriate.

Evaluate forecasting models using:

- MAE.
- RMSE.
- WAPE.
- MASE.
- MAPE where suitable.
- Prediction interval coverage.

Compare each advanced model against a meaningful seasonal baseline.

Generate forecasts for:

- Next month.
- Next three months.
- Next six months.
- Next twelve months where supported by adequate history and validation.

Daily or weekly forecasts must only be generated from genuine daily or weekly observations.

Do not create artificial daily training records by distributing monthly totals across individual dates.

Provide forecast uncertainty intervals.

Enforce logical constraints, including non-negative count predictions and valid percentage ranges.

Save trained models and provide reproducible retraining scripts.

Report actual measured model performance. Never invent an accuracy percentage.

## 14. Feature 7 — Hospital capacity and bed occupancy analytics

Build a hospital resource utilisation and capacity intelligence module.

Analyse:

- Available hospital beds.
- Occupied hospital beds.
- Bed occupancy rates.
- General and acute bed capacity.
- Critical care capacity.
- Seasonal capacity changes.
- Emergency demand versus capacity.
- Regional capacity differences.
- Trust-level capacity trends.
- Sustained high occupancy periods.

Use appropriate denominators, including occupied bed days divided by available bed days where those are the reported measures.

Distinguish between:

- Available beds.
- Occupied beds.
- Available bed days.
- Occupied bed days.
- Staffed or escalation capacity where reported.

Do not treat physical bed availability as equivalent to staffed operational capacity.

Create:

- Bed occupancy dashboards.
- Capacity trend charts.
- Regional comparisons.
- Seasonal pressure indicators.
- Demand-capacity relationship analysis.
- Capacity forecasts where supported.

Investigate statistical associations between bed occupancy, emergency admissions and A&E waiting-time performance.

Document confounding factors and limitations.

## 15. Feature 8 — Statistical anomaly detection

Develop an anomaly detection system capable of identifying unusual healthcare operational activity.

Detect potential anomalies in:

- A&E attendances.
- Emergency admissions.
- Four-hour performance.
- Admission-wait delays.
- Hospital bed occupancy.
- Seasonal healthcare demand.
- Ambulance handover indicators where available.

Compare suitable anomaly detection methods:

- Z-score.
- Robust modified Z-score.
- Interquartile Range.
- Median absolute deviation.
- Statistical process control.
- Isolation Forest.
- Seasonal forecast residual analysis.

Account for normal seasonal variation.

Distinguish potential data quality errors from possible operational anomalies.

Create an anomaly intelligence centre displaying:

- NHS trust.
- Reporting period.
- Affected metric.
- Expected value.
- Observed value.
- Absolute deviation.
- Percentage deviation.
- Anomaly severity.
- Detection method.
- Supporting historical context.

Include an explanation of why each observation was flagged.

Do not claim an anomaly's cause unless supported by independent evidence.

Include an interactive anomaly timeline and downloadable anomaly reports.

## 16. Feature 9 — Resource allocation and what-if scenario simulator

This must be one of the strongest differentiating features of the project.

Build an interactive healthcare operational planning simulator.

Allow users to explore hypothetical scenarios such as:

- A&E attendance increases of 10%, 20% or 30%.
- Severe winter demand.
- Increased emergency admissions.
- Reduced hospital bed availability.
- Increased operational capacity.
- Changes in average length of stay.
- Additional staffing capacity.
- Improved patient discharge throughput.
- Changes in the selected four-hour performance benchmark.

Create interactive sliders, numeric inputs and scenario comparison controls.

Display:

- Baseline demand.
- Forecast demand.
- Simulated demand.
- Available capacity.
- Estimated capacity requirement.
- Potential demand-capacity gap.
- Estimated occupancy under stated assumptions.
- Resource allocation alternatives.
- Uncertainty ranges.
- Sensitivity analysis.

Where appropriate, use a simplified and documented occupancy model or Little's Law under its stated assumptions.

Build a resource allocation optimisation component that considers:

- Forecast operational demand.
- Existing capacity.
- Configurable resource limits.
- Regional allocation constraints.
- Minimum service requirements.
- User-defined allocation priorities.
- Uncertainty in forecast demand.

Use linear programming or another suitable constrained optimisation method.

Compare alternative allocation strategies using metrics such as:

- Unmet modelled capacity requirement.
- Distribution of resource gaps.
- Total additional capacity allocated.
- Equity across comparable regions.
- Sensitivity to assumptions.

Use Monte Carlo simulation where useful to estimate uncertainty in demand and capacity scenarios.

Do not invent actual staffing productivity, average treatment times or patient flow parameters.

Where operational parameters are unavailable, expose them as clearly labelled hypothetical inputs.

The simulator must not claim to establish safe staffing levels, actual clinical capacity, real waiting-time improvements or appropriate patient treatment decisions.

Present all outputs as exploratory operational planning estimates requiring professional validation.

## 17. Feature 10 — Geographical healthcare intelligence

Build an interactive map of NHS healthcare organisations and regional performance.

Use genuine organisational locations and official geographical boundaries where available.

Include:

- NHS trust locations.
- NHS regional boundaries.
- Integrated Care Board boundaries where supported.
- A&E demand heatmaps.
- Regional performance comparisons.
- Hospital capacity indicators.
- Bed occupancy visualisations.
- Forecast demand overlays.
- Anomaly locations.
- Operational pressure indicators.

Implement:

- Interactive map markers.
- Marker clustering.
- Search functionality.
- Trust information popups.
- Region filters.
- Reporting-period filters.
- Metric selection.
- Choropleth maps.
- Accessible colour legends.

Where suitable population denominators exist, calculate population-normalised healthcare activity measures.

Do not divide trust-level activity by unrelated local population counts.

Distinguish service provider locations from patient residence and hospital catchment areas.

When a user selects a trust, display its available performance metrics, historical trends and forecasts.

Include proper map and dataset attribution.

## 18. Feature 11 — Explainable AI

Implement an explainability module using SHAP and other suitable model interpretation techniques.

For supported machine learning forecasting models, provide:

- Global feature importance.
- SHAP summary plots.
- SHAP bar charts.
- Individual prediction explanations.
- Feature contribution analysis.
- Dependence plots where useful.
- Comparison between predicted and actual outcomes.
- Forecast error analysis.

Explain in clear language which variables influenced predictions.

For statistical time-series models, use appropriate decomposition, coefficients and diagnostic visualisations rather than forcing SHAP into unsuitable models.

Provide a model information panel containing:

- Model name.
- Training period.
- Validation period.
- Forecast target.
- Input features.
- Evaluation metrics.
- Model version.
- Forecast limitations.
- Model retraining date.

Distinguish predictive feature importance from causal evidence.

Explain model uncertainty and limitations to non-technical users.

## 19. Feature 12 — Operational pressure monitoring

Develop a transparent operational pressure indicator based on available metrics.

Potential inputs include:

- Demand relative to historical norms.
- Forecast demand increases.
- Four-hour performance.
- Admission-wait breaches.
- Bed occupancy.
- Ambulance handover delays.
- Detected anomalies.

Define a documented scoring methodology.

Support configurable weights and thresholds.

Create operational pressure categories such as:

- Normal.
- Elevated.
- High.
- Very high.

Clearly label these as project-defined analytical indicators, not official NHS escalation categories or clinical risk classifications.

Display:

- Individual contributing factors.
- Pressure trends.
- Regional comparisons.
- Trust-level comparisons.
- Forecast pressure indicators.
- Data completeness.

Do not calculate composite scores when essential inputs are unavailable without explicitly communicating the missing information.

Evaluate the sensitivity of scores to alternative weights and thresholds.

## 20. Feature 13 — Automated monthly management reports

Build a complete healthcare reporting centre.

Generate professional management reports automatically from the latest available published data.

Each report should contain:

- Executive summary.
- Reporting period.
- Key performance indicators.
- A&E attendance trends.
- Four-hour performance.
- Emergency admission trends.
- Trust benchmarking.
- Regional comparisons.
- Hospital capacity analysis.
- Seasonal trends.
- Demand forecasts.
- Significant anomalies.
- Operational pressure indicators.
- Scenario analysis where relevant.
- Evidence-based management considerations.
- Dataset limitations.
- Methodology and source references.

Support:

- PDF reports.
- Excel reports.
- CSV exports.
- Forecast exports.
- Trust-specific reports.
- Regional reports.
- National overview reports.

Implement reusable report templates.

Provide a command to generate new reports when updated data becomes available.

Automated insights must originate from calculated statistics and validated model outputs, not unsupported AI-generated statements.

Use deterministic analytical rules where appropriate.

Create at least one genuine example management report from the successfully processed datasets.

## 21. Microsoft Power BI integration

Power BI must be a major part of this project.

Design a complete professional healthcare business intelligence reporting system.

Create a star-schema data model containing appropriate dimensions and fact tables.

Prepare Power BI-compatible SQL views and analytical datasets.

Design the following Power BI report pages:

1. Executive Healthcare Overview.
2. NHS Trust Performance.
3. A&E Waiting-Time Analysis.
4. Emergency Admissions.
5. Seasonal Demand Intelligence.
6. Hospital Bed Capacity.
7. Geographical Performance.
8. Demand Forecasting.
9. Operational Pressure Monitoring.
10. Data Quality and Reporting Coverage.

Implement or document appropriate Power Query transformations.

Create at least 30 meaningful DAX measures, including:

- Total A&E Attendances.
- Total Emergency Admissions.
- Attendances Within Four Hours.
- Attendances Over Four Hours.
- Four-Hour Performance Percentage.
- Benchmark Gap.
- Previous Month Attendances.
- Month-over-Month Demand Growth.
- Previous Year Attendances.
- Year-over-Year Growth.
- Rolling Three-Month Demand.
- Rolling Twelve-Month Demand.
- Average Daily Attendances.
- Bed Occupancy Percentage.
- Available Bed Days.
- Occupied Bed Days.
- Trust Performance Rank.
- Regional Performance.
- Forecast Demand.
- Forecast Variance.

Ensure all DAX calculations respect valid filter contexts and appropriate numerator-denominator aggregation.

Implement:

- Date intelligence.
- Dynamic titles.
- Interactive slicers.
- Drill-through pages.
- Tooltips.
- Conditional formatting.
- KPI indicators.
- Regional and trust comparisons.

Create a consistent Power BI theme JSON file.

Where the available environment supports genuine Power BI development, create and validate a native Power BI project or report.

If Power BI Desktop is unavailable, produce the closest practical implementation through:

- Power BI-compatible datasets.
- SQL reporting views.
- DAX measure definitions.
- Power Query M scripts.
- Theme JSON.
- Relationship definitions.
- Page design specifications.
- Supported PBIP or semantic model files where technically feasible.
- A step-by-step Power BI setup guide.

Do not create fake PBIX files or claim a report has been validated inside Power BI unless it actually has.

## 22. Interactive web application

Develop a fully functional Streamlit application so recruiters can explore NHS Insight without requiring Power BI Desktop.

The application should connect to the same validated analytical datasets and database.

Required pages:

1. Executive Overview.
2. NHS Trust Benchmarking.
3. A&E Waiting-Time Analysis.
4. Emergency Admissions.
5. Seasonal Demand Intelligence.
6. Demand Forecasting.
7. Bed Capacity and Occupancy.
8. Operational Pressure Centre.
9. Anomaly Detection.
10. Geographical Intelligence.
11. Resource Allocation Simulator.
12. Explainable AI.
13. Management Reports.
14. Data Quality and Pipeline Monitoring.
15. Model Performance.
16. About and Methodology.

All implemented pages must contain real data, valid calculations or clearly labelled simulations.

Avoid placeholder charts, decorative controls that do not work and fabricated statistics.

Use reusable application components and caching where beneficial.

Support interactive filters, date selectors, trust comparisons, downloads, charts and maps.

Create a reproducible demonstration mode using a manageable subset of genuine data.

## 23. UI/UX and branding

Create a professional healthcare analytics identity for NHS Insight.

The application should resemble a polished enterprise healthcare intelligence product rather than a university assignment.

Use:

- Deep navy.
- Professional blue.
- Muted teal.
- Clean white and neutral backgrounds.
- Accessible status colours.
- Consistent typography.
- Clear sidebar navigation.
- Well-designed KPI cards.
- Interactive Plotly charts.
- Responsive layouts.
- Accessible chart labels.
- Helpful tooltips.
- Loading states.
- Empty states.
- Error states.
- Consistent spacing.

Use healthcare-inspired styling without copying the official NHS logo or implying official NHS affiliation.

Use colour only where it communicates meaningful information.

Avoid excessive animations, gradients, clutter and generic AI-generated dashboard designs.

Ensure analytical clarity remains more important than visual decoration.

## 24. Business intelligence and automated insights engine

Build an analytical insights engine that automatically translates meaningful findings into understandable management information.

Example insight categories:

- Significant increases in A&E demand.
- Declining four-hour performance.
- Persistent regional demand differences.
- Potential future capacity pressures.
- Unusually high bed occupancy.
- Emerging seasonal trends.
- Significant trust-level anomalies.
- Changes in emergency admissions.

Every generated insight must reference its underlying data, reporting period, calculated metric and limitations.

Clearly distinguish:

- Observed facts.
- Statistical associations.
- Forecasts.
- Hypothetical scenarios.

Do not generate unsupported recommendations about individual patients, clinical treatment, hospital closures or staffing safety.

## 25. Testing and data validation

Create comprehensive automated tests covering:

- Dataset downloads.
- Spreadsheet parsing.
- Historical schema differences.
- Missing-value handling.
- Duplicate detection.
- Trust organisation mapping.
- Data ingestion.
- SQL calculations.
- KPI definitions.
- Forecast feature engineering.
- Model training.
- Forecast generation.
- Anomaly detection.
- Resource allocation optimisation.
- Scenario simulation.
- Report generation.
- Data export.
- Critical application functionality.

Test important edge cases:

- Missing historical periods.
- Revised publications.
- Zero denominators.
- Suppressed values.
- Trust mergers.
- Missing provider returns.
- Incompatible reporting frequencies.
- Invalid user inputs.
- Insufficient forecasting history.
- Extreme hypothetical demand scenarios.
- Failed external downloads.

Validate calculated national and regional totals against official publications where comparable.

Check that all percentages remain within meaningful bounds.

Confirm that forecast evaluation contains no future-data leakage.

Run automated tests and fix failures.

Implement GitHub Actions for testing, linting and build validation.

## 26. Privacy, ethics and healthcare data governance

Follow responsible healthcare analytics principles.

- Use publicly available aggregate healthcare data.
- Do not collect identifiable patient records.
- Respect dataset licences and attribution requirements.
- Preserve suppressed and missing-value information.
- Avoid misleading hospital rankings.
- Document reporting limitations.
- Document model limitations.
- Evaluate forecasting uncertainty.
- Avoid discriminatory or unsupported analytical conclusions.
- Distinguish operational analysis from clinical recommendations.

The platform must not claim to be a validated clinical decision-support system, an official NHS product or a substitute for healthcare professionals.

Include a clear educational and operational analytics disclaimer within the application and documentation.

## 27. Deployment and reproducibility

Provide a reproducible development and deployment environment.

Include:

- Dockerfile.
- Docker Compose configuration.
- SQL Server configuration.
- Optional DuckDB demonstration mode.
- Environment configuration.
- .env.example.
- Dependency lockfiles.
- Database initialisation scripts.
- Dataset ingestion scripts.
- Model training scripts.
- Report generation scripts.
- Application startup commands.

Never expose passwords, API keys or other secrets.

Support simple local installation where possible.

Provide instructions for Windows development environments as well as Docker-based deployment.

Document how a recruiter can launch and explore the project.

Do not unnecessarily require expensive cloud services or paid APIs.

Do not publicly deploy the project or push to a remote repository without appropriate user authorisation.

## 28. Repository structure

Create a professional repository structure similar to:

```text
NHS-Insight/
├── app/
│   ├── pages/
│   ├── components/
│   └── assets/
├── analytics/
├── config/
├── data/
│   ├── raw/
│   ├── processed/
│   └── external/
├── database/
│   ├── schemas/
│   ├── migrations/
│   └── views/
├── pipelines/
├── forecasting/
├── anomaly_detection/
├── optimisation/
├── explainability/
├── models/
├── notebooks/
├── sql/
├── powerbi/
│   ├── dax/
│   ├── powerquery/
│   ├── themes/
│   └── datasets/
├── reports/
├── scripts/
├── tests/
├── docs/
├── screenshots/
├── .github/
│   └── workflows/
├── AGENTS.md
├── PROJECT_SPEC.md
├── README.md
├── LICENSE
├── Dockerfile
├── docker-compose.yml
├── pyproject.toml
├── .env.example
└── .gitignore
```

Improve this structure where necessary.

Keep exploratory notebooks separate from production application code.

Avoid committing unnecessarily large datasets and model artefacts to GitHub.

Provide reproducible download and training scripts instead.

Ensure the project code licence does not incorrectly relicense third-party healthcare datasets.

## 29. Professional GitHub documentation

Create an outstanding GitHub README.md suitable for a professional portfolio.

Include:

- Project title and description.
- Healthcare business problem.
- Project objectives.
- Key features.
- Intended users.
- Real-world applications.
- Technology stack.
- System architecture diagram.
- ETL pipeline diagram.
- Database ER diagram.
- Dataset descriptions.
- Data source links and attribution.
- Data cleaning methodology.
- Exploratory analysis.
- Advanced SQL capabilities.
- Power BI integration.
- Forecasting methodology.
- Actual model evaluation results.
- Explainable AI.
- Statistical anomaly detection.
- Resource allocation optimisation.
- Application screenshots.
- Installation instructions.
- Docker instructions.
- Testing instructions.
- Analytical findings.
- Healthcare ethics.
- Project limitations.
- Future improvements.

Use Mermaid diagrams where appropriate.

Create additional documentation covering:

- Data dictionary.
- SQL query catalogue.
- Forecast model cards.
- Model evaluation methodology.
- Power BI setup guide.
- Resource allocation methodology.
- Scenario simulator assumptions.
- Data quality methodology.
- Deployment instructions.
- User guide.

Capture genuine screenshots of the running application when possible.

Create an architecture diagram and a clear visual explanation of how the project works.

Include genuine management report examples.

Do not fabricate screenshots, test badges, performance metrics or GitHub statistics.

## 30. Portfolio and career objectives

Ensure this project demonstrates practical competence in:

- Python programming.
- Microsoft SQL Server.
- Advanced T-SQL.
- Data cleaning.
- Data transformation.
- ETL development.
- Data warehousing.
- Statistical analysis.
- Exploratory data analysis.
- Healthcare analytics.
- Business intelligence.
- Power BI.
- DAX.
- Power Query.
- Geospatial analytics.
- Time-series forecasting.
- Machine learning.
- XGBoost.
- Explainable AI.
- SHAP.
- Anomaly detection.
- Mathematical optimisation.
- Monte Carlo simulation.
- Automated reporting.
- Data storytelling.
- Data governance.
- Automated testing.
- Docker.
- Git and GitHub.
- Business problem-solving.

The analytical depth and business intelligence components must remain the central focus.

Do not prioritise unnecessary software engineering complexity over meaningful healthcare analytics.

Generate four strong, ATS-friendly CV bullet points based exclusively on implemented functionality and verified project results.

Also generate:

- A professional GitHub repository description.
- A LinkedIn project description.
- A concise recruiter-facing project summary.
- A five-minute project demonstration script.
- A technical interview explanation.
- Twenty potential technical interview questions with answers based on the actual project.

## 31. Development priorities

Build the project in progressive phases.

### Phase 1 — Data foundation

- Investigate official datasets.
- Download historical records.
- Build data ingestion.
- Clean and validate datasets.
- Design SQL Server schemas.
- Load analytical data.

### Phase 2 — Core healthcare analytics

- Develop advanced SQL queries.
- Implement KPI calculations.
- Build trust benchmarking.
- Implement waiting-time analysis.
- Develop emergency admission analysis.
- Analyse seasonal demand.

### Phase 3 — Predictive analytics

- Develop forecasting baselines.
- Train statistical and machine learning models.
- Evaluate forecasting performance.
- Implement explainable AI.
- Develop anomaly detection.

### Phase 4 — Advanced decision support

- Build hospital capacity analytics.
- Develop geographical intelligence.
- Implement operational pressure indicators.
- Develop the resource allocation simulator.
- Implement optimisation and uncertainty analysis.

### Phase 5 — Business intelligence and application

- Build Streamlit dashboards.
- Prepare the Power BI data model.
- Develop DAX measures.
- Build Power BI reports where supported.
- Implement management reports and exports.

### Phase 6 — Quality and publication

- Execute automated tests.
- Fix defects.
- Validate analytical results.
- Capture genuine screenshots.
- Complete documentation.
- Prepare the repository for GitHub.

Prioritise a working end-to-end analytical system early, then progressively implement the advanced features.

Do not unnecessarily simplify the project.

## 32. Final acceptance criteria

The project should only be considered complete when:

- Genuine NHS datasets have been sourced and documented.
- Historical data has been cleaned and validated.
- The automated ETL pipeline is functional.
- A working analytical database is available.
- SQL Server implementation and deployment scripts are provided.
- Advanced T-SQL queries are implemented.
- Executive healthcare dashboards work.
- NHS trust benchmarking works.
- Four-hour waiting-time analysis works.
- Emergency admission analytics works.
- Seasonal demand analysis works.
- Forecasting models have been trained and evaluated.
- Forecast uncertainty is communicated.
- Explainable AI works where supported.
- Statistical anomaly detection works.
- Hospital bed capacity analysis works.
- Geographical visualisations work.
- Resource allocation simulation works.
- Optimisation functionality has been tested.
- Automated management reports can be generated.
- Power BI integration artefacts are available.
- The interactive web application works.
- Automated tests have been executed.
- Critical errors have been resolved.
- GitHub documentation is complete.
- Data limitations and incomplete features are transparently documented.

Do not mark incomplete, simulated or untested features as fully validated production functionality.

At completion, generate a final development report containing:

- Implemented features.
- Actual datasets and reporting periods.
- Actual processed record counts.
- Data quality results.
- Verified analytical findings.
- Model evaluation results.
- Test results.
- Screenshots where available.
- Application startup instructions.
- Power BI setup instructions.
- Known limitations.
- Remaining work.

## 33. Begin implementation

Start developing NHS Insight immediately.

Inspect the working directory, verify the official NHS datasets and create a development plan.

Then proceed with data engineering, SQL Server development, healthcare analytics, forecasting, anomaly detection, explainable AI, resource allocation optimisation, Power BI integration, dashboard development, testing and documentation.

Create the actual project files and execute the necessary development commands within the available environment.

Do not simply provide code snippets or instructions for me to implement manually.

Make the analytical methodology reproducible, transparent and professionally documented.

Your objective is to build a complete, credible, MSc-level, portfolio-ready healthcare intelligence platform called NHS Insight that demonstrates advanced Data Analytics, Business Intelligence, Data Science and operational decision-support capabilities.