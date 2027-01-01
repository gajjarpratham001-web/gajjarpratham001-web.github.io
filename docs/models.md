# Forecasting and anomaly methods

The target is daily observed trip volume for four separate series. Combined means Tube plus bus. Fit one model per series. Weekly forecasts start immediately after the final historical day. The independently fitted Tube and bus projections need not sum to the direct combined forecast.

## Origin discipline

For a seven-day horizon use weekday indicators, weekend, month, bank holiday, Christmas, winter break, annual sine and cosine, lags at 7, 14, 21 and 28 days and trailing means over 7 and 28 days ending at lag 7. Thus, even on the seventh target day, every demand input comes from a completed day at the origin. Drop the first 34 rows for warm-up. Standardisation for Ridge is fitted inside each fold. No observed future weather enters the model.

Last week repeats the value seven days earlier. Four weekdays uses the mean at four weekly lags. Rolling mean uses 28 days ending seven days before the target. The historical mean baseline uses the available training targets after warm-up. Ridge uses alpha 10. The random forest fits 90 trees with at least two examples per leaf and feature fraction 0.85, seeded with 31.

| Series | Validation | Final test | Published forward window |
|---|---|---|---|
| Tube, bus, combined | 4 Oct – 28 Nov 2026 | 29 Nov – 26 Dec 2026 | 27 Dec 2026 – 2 Jan 2027 |
| Cycles | 9 Mar – 3 May 2026 | 4–31 May 2026 | 1–7 Jun 2026 |

Each week, refit using data available before the forecast origin. Compare 56 validation predictions by MAE, freeze the winning method and report 28 rolling test predictions. Prior test observations can enter later fits once observed. All methods then refit on the complete history. Predictions are rounded and clipped at zero. Train with `python -m pipelines.build` after ingestion. Local Joblib files contain the fitted models, selected name, recent history, holidays and interval width. Treat binary model files as trusted local output only.

* MAE is mean absolute daily error in journeys. RMSE gives larger misses more weight. WAPE is total absolute error divided by total observed demand. The zero-total case returns null. R² compares squared error to a constant equal to the observed test mean.
* A symmetric band uses the higher empirical 90th percentile of absolute validation residuals with a zero floor. This is a descriptive band. Reusing validation data for selection limits calibration. Observed test coverage was 78.6% combined, 60.7% Tube, 85.7% bus and 92.9% cycling. Christmas travel is an important stress case.
* The interface reports impurity importance for the fitted forest even where Ridge is the deployed model. Correlated lags can share importance. This is a global forest diagnostic with no causal interpretation. SHAP and local explanations are outside this build.

## Exceptions

For each day, compute the expected value and sample standard deviation from eight previous matching weekdays. Require eight observations. Divide the deviation by the larger of that standard deviation and a scale floor (20,000 passenger journeys, 800 station entries or 100 cycle hires). Flag absolute scores of 3 or higher and mark 5 or higher as high severity. The station screen selects stations averaging over 5,000 entries over observed days in the last 84 days, retaining their last four flags. This retrospective station selection is for operational triage and is separate from forecast evaluation.

The timestamp is the daily observation key. A flag can coincide with holidays, data outages or operational incidents. No causal diagnosis is implied.
