let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="vMonth"]}[Data],
    Selected = Table.SelectColumns(Rows, {"MonthStart", "DaysInMonth", "CalendarYear", "MonthNumber", "YearMonth", "FiscalStartYear"}),
    Typed = Table.TransformColumnTypes(Selected, {{"MonthStart", type date}, {"DaysInMonth", Int64.Type}, {"CalendarYear", Int64.Type}, {"MonthNumber", Int64.Type}, {"YearMonth", type text}, {"FiscalStartYear", Int64.Type}}, "en-GB")
in
    Typed
