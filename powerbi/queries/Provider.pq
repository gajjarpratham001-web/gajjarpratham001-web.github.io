let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="Provider"]}[Data],
    Selected = Table.SelectColumns(Rows, {"Code", "LatestName", "FirstReport", "LastReport"}),
    Typed = Table.TransformColumnTypes(Selected, {{"Code", type text}, {"LatestName", type text}, {"FirstReport", type date}, {"LastReport", type date}}, "en-GB")
in
    Typed
