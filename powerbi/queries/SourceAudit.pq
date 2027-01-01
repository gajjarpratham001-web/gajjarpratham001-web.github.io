let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="ReleaseLog"]}[Data],
    Selected = Table.SelectColumns(Rows, {"Sha256", "SourceURL", "ReportingPeriod"}),
    Typed = Table.TransformColumnTypes(Selected, {{"Sha256", type text}, {"SourceURL", type text}, {"ReportingPeriod", type text}}, "en-GB")
in
    Typed
