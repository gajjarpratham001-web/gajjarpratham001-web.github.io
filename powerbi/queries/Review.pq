let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="ExceptionLog"]}[Data],
    Selected = Table.SelectColumns(Rows, {"MonthStart", "ScopeName", "Metric", "Observed", "Expected", "ZScore", "Severity"}),
    Typed = Table.TransformColumnTypes(Selected, {{"MonthStart", type date}, {"ScopeName", type text}, {"Metric", type text}, {"Observed", type number}, {"Expected", type number}, {"ZScore", type number}, {"Severity", type text}}, "en-GB")
in
    Typed
