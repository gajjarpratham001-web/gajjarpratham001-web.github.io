# Bike redistribution and scenarios

## Monday morning plan

The planning date is 1 June 2026. Mean departures and returns at each dock use 07:00–09:59 on 20 and 27 April and 11 and 18 May. These are the previous four non-holiday Mondays. The dock estimate is a seasonal average. The separate network-wide cycling forecast is a fitted regression.

1. Restrict to matched docks with positive capacity. Use a shared capacity override or the later BikePoint capacity. Assume each opens at the chosen fill percentage, rounded to whole bikes. This is a scenario because later API inventory cannot reconstruct opening stock.
2. Scale the expected net outflow by the chosen demand adjustment. Round to the nearest unit and floor at zero. A deficit is the amount above starting stock. Count the full shortfall even when it exceeds free dock space. Donors can give only opening stock beyond net requirements and two reserve bikes. Expected returns never create imaginary opening inventory.
3. Add directed donor-to-recipient edges within the radius. Cost is great-circle distance rounded to metres per bike. Limit receipts by both initial shortage and empty dock spaces. Limit total volume by the transfer budget.
4. Maximise covered shortfall and minimise bike-metres conditional on that flow. NetworkX implements the backend solution. The browser uses successive shortest augmenting paths including reverse residual edges. Equivalent solutions may differ when costs tie. The recommendations are displayed in descending original shortage order.
5. Compare unmet net departures before and after, bikes moved, count of transfer links and estimated bike-km. The default settings give 341 initial unmet units, 100 moves by bike count, 241 remaining units, 51 links and 26.883 bike-km. Both implementations agreed on volume and cost.

The model omits intra-window sequencing, full-dock return failures, truck capacity, road routes, traffic and labour. High net outflow relative to capacity can require repeated visits. The map links geographic endpoints, without claiming actual routes. No monetary benefit is inferred.

## General scenario

The baseline is the sum of seven selected model predictions. Multiply it by one plus the demand change. Assume baseline capacity equals baseline demand and reduce capacity by the user-selected fraction. Divide positive excess by the user-defined trips per resource unit and round up. A unit has no predetermined vehicle or employee equivalence.

The location table scales a separate historical exposure measure uniformly. Rail entries cover all reported rail stations and cycle volumes span six months. It is a sensitivity ranking, not a causal estimate of how passengers reroute after closure. No event, weather or closure elasticities are assumed.
