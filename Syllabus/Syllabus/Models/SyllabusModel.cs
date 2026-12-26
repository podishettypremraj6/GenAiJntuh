namespace Syllabus.Models;

public class SemesterSyllabus
{
    public string Regulation { get; set; } = string.Empty;
    public string Branch { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public List<SubjectSyllabus> Subjects { get; set; } = [];
}


public sealed record ChatTurn(string Role, string Content); // "user" | "assistant"

public sealed record SubjectChatRequest(
    string Regulation,
    string Branch,
    string Semester,
    string SubjectCode,
    string Message,
    IReadOnlyList<ChatTurn>? History = null
);

public sealed record SubjectChatResponse(string Reply);



public class SubjectSyllabus
{
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string YearSem { get; set; } = string.Empty;
    public int Credits { get; set; }
    public string PreRequisites { get; set; } = string.Empty;
    public List<string> CourseObjectives { get; set; } = [];
    public List<string> CourseOutcomes { get; set; } = [];
    public List<UnitSyllabus> Units { get; set; } = [];
    public List<string> TextBooks { get; set; } = [];
    public List<string> ReferenceBooks { get; set; } = [];
}

public class UnitSyllabus
{
    public string Unit { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Hours { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
}