let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="vDepartment"]}[Data],
    Selected = Table.SelectColumns(Rows, {"MonthStart", "Code", "Region", "Dept", "Attend", "Within4", "Over4"}),
    Typed = Table.TransformColumnTypes(Selected, {{"MonthStart", type date}, {"Code", type text}, {"Region", type text}, {"Dept", Int64.Type}, {"Attend", Int64.Type}, {"Within4", Int64.Type}, {"Over4", Int64.Type}}, "en-GB")
in
    Typed
