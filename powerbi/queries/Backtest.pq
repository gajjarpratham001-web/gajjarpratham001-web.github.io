let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="Backtest"]}[Data],
    Selected = Table.SelectColumns(Rows, {"MonthStart", "Metric", "Observed", "Prediction", "SeasonalBaseline", "Method"}),
    Typed = Table.TransformColumnTypes(Selected, {{"MonthStart", type date}, {"Metric", type text}, {"Observed", type number}, {"Prediction", type number}, {"SeasonalBaseline", type number}, {"Method", type text}}, "en-GB")
in
    Typed
