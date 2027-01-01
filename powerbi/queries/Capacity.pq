let
    Db = Sql.Database("localhost", "Insight"),
    Rows = Db{[Schema="dbo", Item="vCapacity"]}[Data],
    Selected = Table.SelectColumns(Rows, {"QuarterEndMonth", "Code", "Region", "Available", "Occupied", "AcuteOpen", "AcuteUsed", "MaternityOpen", "MaternityUsed", "MentalOpen", "MentalUsed", "LearningOpen", "LearningUsed", "QuarterDays"}),
    Typed = Table.TransformColumnTypes(Selected, {{"QuarterEndMonth", type date}, {"Code", type text}, {"Region", type text}, {"Available", type number}, {"Occupied", type number}, {"AcuteOpen", type number}, {"AcuteUsed", type number}, {"MaternityOpen", type number}, {"MaternityUsed", type number}, {"MentalOpen", type number}, {"MentalUsed", type number}, {"LearningOpen", type number}, {"LearningUsed", type number}, {"QuarterDays", Int64.Type}}, "en-GB")
in
    Typed
