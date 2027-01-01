// Tabular Editor Advanced Scripting. Set the absolute path for the checked-out DAX file.
var path = @"C:\NHS-Insight\powerbi\measures.dax";
var home = Model.Tables["Activity"];
foreach(var row in System.IO.File.ReadAllLines(path)){
    var eq = row.IndexOf(" = ");
    if(eq <= 0) continue;
    var name = row.Substring(0,eq);
    if(!Model.AllMeasures.Any(m => m.Name == name))
        home.AddMeasure(name,row.Substring(eq+3),"NHS Insight");
}
