let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="Outlook"]}[Data],
    Selected = Table.SelectColumns(Rows, {"MonthStart", "ScopeName", "Metric", "Estimate", "LowerBound", "UpperBound", "Model"}),
    Typed = Table.TransformColumnTypes(Selected, {{"MonthStart", type date}, {"ScopeName", type text}, {"Metric", type text}, {"Estimate", type number}, {"LowerBound", type number}, {"UpperBound", type number}, {"Model", type text}}, "en-GB")
in
    Typed
