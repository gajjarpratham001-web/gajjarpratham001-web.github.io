let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="Region"]}[Data],
    Selected = Table.SelectColumns(Rows, {"Region"}),
    Typed = Table.TransformColumnTypes(Selected, {{"Region", type text}}, "en-GB")
in
    Typed
