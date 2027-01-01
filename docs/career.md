# NHS Insight · Career materials

## Four CV bullets

* Built a Python and SQL Server pipeline for 159 public inputs, validating 24,829 NHS A&E provider-months against 116 months of published England totals.
* Developed 37 T-SQL analyses and a Power BI integration package with 48 DAX measures, 11 Power Query imports and a dimensional model for activity, capacity and reporting coverage.
* Evaluated eight forecasting methods using chronological validation and a 12-month holdout, reporting 3.74% attendance WAPE and 1.83% admissions WAPE for the selected models alongside stronger test baselines.
* Published a 16-page interactive dashboard with provider benchmarking, regional maps, TreeSHAP analysis, constrained bed allocation and 2,000-draw sensitivity tests, plus reusable PDF and Excel reports.

## GitHub description

NHS England emergency care analytics with Python, SQL Server, Power BI assets and Streamlit. Compare providers, assess forecasts and explore hypothetical capacity plans.

## LinkedIn project description

I built [NHS Insight](https://gajjarpratham001-web.github.io/NHS-Insight/) to explore what rising demand means for emergency care reporting in England. In November 2026, reported A&E activity rose 5.3% year on year while the share completed within four hours fell 1.2 percentage points.

I reconciled 116 months of provider totals against published England figures, kept gaps in timing data visible and compared eight forecasting methods. A simple annual baseline outperformed the models selected for visits and admissions on the held-out year. That result is visible alongside the forecasts.

The project includes an interactive dashboard, SQL Server warehouse, Power BI modelling files and downloadable management reports. The capacity simulator lets visitors change assumptions about length of stay and resources. It is an independent educational exercise using public aggregates.

## Recruiter summary

Pratham Gajjar, MSc Artificial Intelligence at the University of East London, built an end-to-end emergency care analysis using published England statistics. The project demonstrates data reconciliation, SQL querying, BI modelling, forecasting and clear reporting of uncertainty. The live dashboard runs without sign-in.

## Five-minute demonstration

**0:00–0:45 · Start with the business question.** Open the [overview](https://gajjarpratham001-web.github.io/NHS-Insight/). “In November, England recorded 2.47 million attendances, up 5.3% in a year. Four-hour performance fell by about 1.2 percentage points. I want to know whether reporting coverage or the service mix affects our interpretation.” Switch the activity chart from visits to admissions.

**0:45–1:30 · Check the measurement.** Select A&E waiting times and Type 1. “Major departments have a different mix from other departments. I compare counts for timed attendances only. If a provider did not submit timings, I keep the gap visible.” Switch to Emergency admissions and point out the separate decision-to-admit clock.

**1:30–2:15 · Compare like with like.** Open Trust benchmarking and choose two providers. “My default ranking requires Type 1 activity, at least 5,000 visits and 99% timing coverage. It describes one measure. Case mix, mergers and service changes still matter.” Open Geography and select a site to show why the parent provider is the reporting unit.

**2:15–3:15 · Explain the model choice.** Show Model performance. “I selected a model on three historical validation windows, then opened the last year once. The moving average gave 3.74% WAPE, but seasonal naive and SARIMA did better on that test year. I’ve kept the original selection and reported both results.” Switch to Explainable AI and point to the next-month XGBoost comparison.

**3:15–4:15 · Run a what-if exercise.** Open Resource allocation. “Assume a 10% increase and five days per admission. At 90% occupancy, the hypothetical shortfall is about 10,562 bed equivalents. A concentrated allocation lowers it to 9,062.” Add a regional floor and inspect the new distribution. “These assumptions omit staffing and electives. We’re exploring how the allocation rule behaves.”

**4:15–5:00 · Show the evidence.** Download the PDF and open Data quality. “The inputs are public. I checked six main monthly totals against the independent series, retained a record of component exceptions and tested the SQL queries on SQL Server. I would next evaluate archived publication vintages and review the measures with an operational analyst.”

## Technical interview explanation

The core challenge was preserving the unit of analysis. Monthly provider returns, quarterly average beds and daily winter reports cannot be joined directly without inflating counts. I stored them as separate facts, related them through reporting dimensions where justified, and only joined three complete months to one quarter for the association study. I used SQL Server for the BI layer and a frozen aggregate release for a portable web demonstration. The same snapshot lets a reviewer reproduce tests without depending on changing upstream files.

## Twenty interview questions and answers

1. **Why are the national rows kept separate?** They repeat provider totals. I use them as controls and for national forecasting.
2. **What did you do with missing four-hour data?** I excluded missing timed counts from the denominator and showed the share of visits with reported timing.
3. **How do you combine trust percentages?** Sum valid numerators and denominators before division. A simple average overweights small providers.
4. **Why can’t the 12-hour count be added to the four-hour arrival breaches?** Their clocks start at different events and populations overlap.
5. **Why keep code changes separate?** Without a confirmed succession mapping I cannot assume the same set of services continued after reorganisation.
6. **How do you handle revised files?** The download stage can refetch unchanged URLs, compare hashes, store a new raw copy and retain the previous fingerprint.
7. **What protects against duplicate loads?** Composite keys, duplicate checks, staged replacement of the relevant SQL month and a transaction around the load.
8. **How do you align monthly activity to beds?** Aggregate a complete calendar quarter and join it once to the equivalent KH03 quarter.
9. **Why use bed-days?** Daily averages need weighting by the number of days in each quarter when combining periods.
10. **What is the role of DAX?** It calculates ratios, ranks, rolling totals and gaps under explicit report filters. Forecasts require one scope to avoid double counting.
11. **Why compare eight methods?** A complex predictor should earn its place against a historical mean, a seasonal repeat and a moving average.
12. **How did you prevent leakage?** All fitting cutoffs precede the forecast horizon. Lag features use prior values and recursive predictions replace unavailable future observations.
13. **What did the holdout teach you?** Simpler annual repeats beat the selected visit and admission forecasts. I would collect new forecast origins before changing the selection rule.
14. **How should users interpret the error band?** It uses past absolute validation errors. Coverage on twelve unseen months is a descriptive check with a small sample.
15. **What does TreeSHAP explain?** It decomposes the fitted XGBoost estimate relative to a baseline. Contributions are model associations.
16. **Why robust anomaly scores?** Medians and median absolute deviations reduce the influence of earlier spikes. Scale floors prevent tiny historical variation from dominating.
17. **How is the pressure score validated?** I test arithmetic and bounds. Its operational usefulness would need separate practitioner validation.
18. **What does the linear program optimise?** It maximises gap-weighted additions subject to regional lower and upper bounds and a shared budget. Large gaps can dominate.
19. **What does Monte Carlo add?** Repeated triangular demand draws show how the residual gap varies under a fixed allocation. The inputs are assumptions.
20. **What would make this suitable for operational use?** Archived release vintages, verified organisation histories, clinically reviewed definitions, governance, monitoring and a prospective evaluation with decision owners.
