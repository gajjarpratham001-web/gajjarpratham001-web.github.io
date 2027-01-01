## Scope and definitions

Independent educational analysis of published NHS England aggregates by Pratham Gajjar. No official affiliation, patient-level inference or clinical use. Monthly A&E returns, quarterly overnight bed figures and winter daily operational snapshots have different reporting populations.

A four-hour rate divides attendances completed within four hours of arrival by all timed attendances. Missing counts stay missing. DTA measures start at the decision to admit. Reports count attendances, not unique people. NHS provider codes appear as reported and may change with mergers.

## Data dictionary

The same release drives the browser, Streamlit, SQL, Excel and PDF outputs. Each monthly period is YYYY-MM. Quarter labels give the final month. The SQL loader uses the first day of that month as its key. The public snapshot rounds floating point fields to five decimals. Headline counts are integers.

| Data | Keys and units | Meaning |
| --- | --- | --- |
| ae | period, code | Monthly provider return. name and region are the published labels for that period. An organisation may operate many sites. |
| england | period | Published national monthly activity and performance. Use this for controls and modelling. Never append it to providers when calculating totals. |
| regions | period, code | Region name as code. Sum provider numerators and denominators before dividing. Seven comparable regional labels from April 2019. |
| providers | code | Latest name and region, first and last reporting periods, number of submissions and calendar span. |
| attend, t1, t2, t3 | attendance counts | All departments, major, single-specialty and remaining published group including types 3 and 4 as applicable. |
| within4, over4, w1–w3, o1–o3 | timed attendances | Arrival to admission, transfer or discharge. w and o columns apply to individual department types. |
| via, other, admit | emergency admissions | Via A&E, other routes, all routes. Only via belongs in the A&E conversion numerator. |
| dta4, dta12 | delay counts | Over four and over twelve hours after decision to admit. The latter overlaps the former. Does not measure total time from arrival. |
| performance, coverage | percent | 100 × within4 / (within4 + over4), and 100 × (within4 + over4) / attend. No inference of mean waiting time is possible. |
| daily, growth, last_year | visits/day, percent, count | Calendar-day mean of monthly arrivals, annual change and arrivals exactly 12 months earlier for the same code. A mean is not a daily observation. |
| beds, bed_totals | provider-quarter or England quarter | open and used are average beds available and occupied per day. Suffixes all, acute, maternity, mental and learning denote total, general and acute, maternity, mental illness and learning disability. |
| quarterly | quarter-end month | Three complete national months summed, with timed rate recomputed, paired to the same KH03 quarter. Occupancy is 100 × occupied / available. Multiply daily bed counts by quarter days before adding across quarters. |
| daily table | day | Winter snapshot. Known and unknown durations partition ambulance handovers. Counts over 30 and 60 minutes overlap. Critical and acute bed counts are daily snapshots. Stay fields count the published long-stay groups. Never add these to KH03. |
| sites | site, code | Directory identifier, parent code, sector, name, latitude and longitude. The linked population varies with selected month. |
| forecast | scope, metric, period | Point estimate, lower and upper error bounds and model. Performance and occupancy use 0–100. |
| anomalies | code, period, metric | Reported and expected value, difference, relative change, signed robust score, rule severity and IQR cross-check. |
| plan, example | region | Next monthly admission projection, bounds, latest G&A capacity, calendar days and illustrative allocation. |
| reconciliation | feed, period | Provider sums minus per-file controls for ae and beds. For time series, published national values minus provider sums. Nulls mean inapplicable metrics. |

## Quality rules and sourcing

The [manifest](sources.json) links every release. Raw copies use their SHA-256 prefix in filenames. Re-fetching a revision records the prior hash. Calendar periods are parsed from release titles. The A&E parser locates the total emergency admissions heading to allow historic changes in route detail. The overnight layout is independently checked. Empty and suppressed numeric fields become missing. Rows that fail checks and original invalid components are kept in [audit extracts](quality/). Run refresh in a disposable copy and inspect audit files before publication. Multi-file source releases can change independently.

* 24,830 candidate A&E rows. The March 2021 NQ106 row carries no activity and was excluded. No duplicate provider-months. Among retained rows, 686 have no timing counts. Alternative reporting trials can affect coverage. Provider closure or absence cannot be inferred from a missing return.
* AC008 had a negative within-four-hours Type 1 component in July and August 2017. Both paired Type 1 timing components were excluded in each row. The separate valid all-department totals reconcile. This leaves one-count Type 1 differences for those two months.
* 7,374 quarterly bed rows retained with no duplicate keys. Twenty-one mental illness pairs with occupied greater than available were set to missing. Independent reported overall totals remain available. Summing the specialties need not reproduce all beds.
* ODS codes are uppercased and trimmed. The latest name supports search. The historical label remains on the fact. The project does not fabricate predecessor links. Trust mergers can break comparability even when a code survives. Rankings are descriptive. Peer eligibility requires reported Type 1 activity, 5,000 visits and 99% timing coverage by default. The dashboard allows volume and mix changes. Higher values rank first regardless of whether high values are desirable.
* Geographic boundaries are generalised [ONS NHS England regions](https://geoportal.statistics.gov.uk/) for January 2024. Directory coordinates come from [NHS.UK](https://assets.nhs.uk/data/foi/Hospital.csv) via ParentODSCode. A directory entry is not necessarily an emergency department. No patient home locations or defensible catchment populations are available. This excludes resident per-capita rates and ICB attribution. A provider-level flag at multiple linked sites is a single parent observation.
* National monthly controls are independently published. Regional tests verify aggregate consistency against England, without claiming independent regional certification. Beds represent reported availability, which cannot establish actual staffed capacity. The [95% reference](benchmarks.csv) is a historical comparator over the study period. It does not encode changing operational plans. The browser reference can be changed.
* Use of public aggregates reduces privacy risk. No personal linkage, patient-level inference, suppression reversal or reidentification is appropriate. The public site serves local assets. Streamlit's optional site map may request a basemap from its provider.

## Alerts and statistical interpretation

For each sufficiently long series, compare the current annual difference with the preceding 24 differences, requiring at least 18 observations. The expected value is last year's observation plus their median, bounded to the outcome range. Divide the surprise by 1.4826 × MAD with lower limits of 100 visits, 50 admissions, 1.5 performance points or 30 DTA twelve-hour waits. A magnitude of 3.5 triggers review and 5 is high. A separate check tests whether the change exceeds both twice the interquartile range and three floors. These heuristics cover England, regions and provider returns with Type 1 activity. The 3,279 flags include correlated metrics and nested areas. They are review items, not independent incidents or formal significance tests.

The pressure index clips each factor to [0,1] and takes 100 times the weighted mean. Defaults are 50% on (95 − performance) / 40, 30% on (100 × dta12 / admit) / 20 and 20% on annual attendance growth / 20. The DTA rate uses all emergency admissions as a proxy denominator. Changes in admission route composition can affect it. Missing factors produce no index. The initial review threshold is 60. The published score uses fixed defaults. Interactive weights only affect the pressure page. This is an unvalidated analytic construct.

Monthly average visits per day since January 2022 were grouped by calendar month for a Kruskal–Wallis test. H = 13.801 with 11 degrees of freedom and p = 0.244. There is limited evidence of a calendar-month difference in this window. Autocorrelation, secular trends and few observations per month limit inference. Rank correlations on full quarters are descriptive. Neither procedure identifies causal effects.

## Allocation exercise

Model each region independently before applying a shared budget. Let A be the next-month regional admission forecast, g the hypothetical proportional increase, L assumed days of stay, D days in the month, t target occupancy as a fraction, and C reported G&A daily beds from the latest quarter adjusted by the capacity slider.

1. Modelled demand is A × (1 + g). Required beds are demand × L / (D × t). The shortfall G is max(0, required − C). This steady-state approximation ignores flow across calendar boundaries.
2. Maximise the sum of additions x weighted by (1 + G/C) and optionally doubled for a priority region. Each x lies between min(floor,G) and min(cap,G). Total additions cannot exceed the budget. Infeasible limits produce a visible error. The Python version solves a continuous linear program using SciPy HiGHS. In the browser, assigning floors followed by descending marginal weight is exact for one budget constraint and independent bounds.
3. Compare with min(G, cap, budget / 7) in each region. This simple comparator ignores floors and does not reassign unused shares. Its result is not a second optimum. The default allocation concentrates resources in one region. Use floors or caps to examine distributional trade-offs. No claim of fairness follows from the objective.
4. Draw 2,000 triangular samples per region using forecast low, estimate and high. Recalculate the shortfall after the fixed allocation and report its 90th percentile. Python and browser generators differ, so simulation percentiles can vary slightly. Both are seeded. Triangular bounds are illustrative, not a calibrated demand distribution.

The default December 2026 illustration uses 10% demand growth, five days of stay, no capacity change, 90% target occupancy and 1,500 bed equivalents. Estimated unmet demand falls from 10,562 to 9,062 bed equivalents. Equal shares leave 9,328 because some shares are unused. All-route admissions include activity outside G&A, while G&A beds also serve elective activity. Ignoring transfers, staffing, queues, variability and non-emergency workloads makes this a sensitivity exercise only. It cannot predict safe capacity or waiting-time improvements.
