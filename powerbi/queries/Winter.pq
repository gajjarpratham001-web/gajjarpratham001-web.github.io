let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="DailySnapshot"]}[Data],
    Selected = Table.SelectColumns(Rows, {"ReportDate", "Known", "Over60", "Handovers", "CriticalOpen", "CriticalUsed", "Diverts"}),
    Typed = Table.TransformColumnTypes(Selected, {{"ReportDate", type date}, {"Known", Int64.Type}, {"Over60", Int64.Type}, {"Handovers", Int64.Type}, {"CriticalOpen", Int64.Type}, {"CriticalUsed", Int64.Type}, {"Diverts", Int64.Type}}, "en-GB")
in
    Typed
