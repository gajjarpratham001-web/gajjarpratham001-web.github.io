let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="vMonthly"]}[Data],
    Selected = Table.SelectColumns(Rows, {"MonthStart", "Code", "Region", "ReportedName", "Attend", "Within4", "Over4", "Admit", "Via", "Other", "Dta4", "Dta12", "Pressure"}),
    Typed = Table.TransformColumnTypes(Selected, {{"MonthStart", type date}, {"Code", type text}, {"Region", type text}, {"ReportedName", type text}, {"Attend", Int64.Type}, {"Within4", Int64.Type}, {"Over4", Int64.Type}, {"Admit", Int64.Type}, {"Via", Int64.Type}, {"Other", Int64.Type}, {"Dta4", Int64.Type}, {"Dta12", Int64.Type}, {"Pressure", type number}}, "en-GB")
in
    Typed
