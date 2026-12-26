using Syllabus.Models;

namespace Syllabus.Interface
{
    public interface IPdfParserService
    {
        string ExtractRawText(Stream pdfStream);
        List<SubjectSyllabus> ParseSubjects(Stream pdfStream);
        string NormalizeSemesterKey(string yearSem);
    }
}
