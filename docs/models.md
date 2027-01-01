# Forecast model cards

## Design

Monthly England outcomes run from April 2017 through November 2026. Each model first fits 80 months through November 2023. The next two expanding origins use data through May and November 2024. Each forecasts 12 months. The 36 validation predictions cover 24 unique calendar months, giving extra weight to overlapping months. Validation MAE selects a method independently for each target.

The final test uses a single origin through November 2025 and 12 unseen months through November 2026. No test values are supplied to the forecasts. The deployed model is then refitted on all 116 months and predicts from December 2026 through November 2027. Releases were retrieved together. This retrospective evaluation cannot reproduce the exact vintages available at historical cutoffs. Reporting revisions can improve or worsen estimated performance.

The candidates are the training mean, prior-year seasonal naive, fixed last-three-month mean, additive damped Holt-Winters, SARIMA (1,0,0)(0,1,0)[12] with intercept, linear regression, random forest and XGBoost. The last three use cyclical month, quarter, month length, winter indicator, lags 1 and 12, trailing three- and twelve-month means, three-month standard deviation and index. Training rows use prior observations only. Multi-step predictions append previous predictions. Tree seeds are fixed. Count outputs are clipped at zero and percentages at 0–100.

MAE is mean absolute error. RMSE gives additional weight to large misses. WAPE divides total absolute error by total actuals. MASE uses the mean absolute seasonal difference of the initial training window for validation and the full pretest window for testing. A value below one compares favourably to this historical scale, even when a seasonal baseline does better on the test itself.

## Outcomes

| Target | Selected method and test error | December 2026 estimate and empirical range | Limitation |
| --- | --- | --- | --- |
| Visits | Three-month mean, MAE 89,311 | 2,472,226 [2,289,322–2,655,130] | The selected flat path misses calendar effects. Seasonal naive MAE was 75,437 and SARIMA achieved 44,063 on the test. |
| Emergency admissions | Random forest, MAE 9,802 | 545,765 [519,183–572,347] | Seasonal naive MAE was 6,083. Recursive errors can compound and tree estimates extrapolate poorly. |
| Four-hour performance | Seasonal naive, MAE 1.079 percentage points | 73.84% [71.03–76.66] | Repeats previous calendar months. Shifts in access, timing coverage and policy are unmodelled. |

The national error band adds and subtracts the empirical 90th percentile of absolute validation errors using the higher order statistic. It pools horizons. Coverage was 11/12, 12/12 and 12/12 respectively. The samples overlap and the selected model used those same validation months. Coverage is descriptive without a formal guarantee. Keep selection frozen until a new evaluation window is available.

## Local and quarterly baselines

Three-month provider and regional estimates require 36 consecutive, positive observations through the latest month for each series. Missing history suppresses predictions. The model repeats the prior year's corresponding months and uses absolute seasonal differences for bands. For G&A occupancy a lag of four quarters gives a four-quarter projection. Local and quarterly baselines do not share the national backtest. Independently forecast scopes need not reconcile.

## Explainability and maintenance

XGBoost provides TreeSHAP contributions via native pred_contribs. Global bars show mean absolute contribution across fitting rows. The dot distribution shows signed contributions by training month. The local breakdown adds to the first raw XGBoost prediction relative to its expected value. The selected models are different. Correlated lags can share credit, and no contribution establishes causation. STL is a full-history descriptive decomposition. It is never a predictive input.

Use the Model Performance page for exact validation and test metrics. Rerun forecast.py after ETL to produce joblib artefacts with learned estimators, history, scale, selected name and width. Simple baselines use the saved history. Only load artefacts from a trusted build. Reassess by horizon and compare newly observed months with their saved forecast before any operational application.
