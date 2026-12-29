using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using Syllabus.Interface;
using Syllabus.Models;



namespace Syllabus.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SyllabusController : ControllerBase
{
    private readonly IPdfParserService _pdfParser;
    private readonly IMemoryCache _cache;
    private readonly IWebHostEnvironment _env;

    public SyllabusController(
        IPdfParserService pdfParser,
        IMemoryCache cache,
        IWebHostEnvironment env)
    {
        _pdfParser = pdfParser;
        _cache = cache;
        _env = env;
    }

    // GET /api/syllabus/R22/CSE-NETWORKS/1-1
    [HttpGet("{regulation}/{branch}/{semester}")]
    public IActionResult GetSyllabus(string regulation, string branch, string semester)
    {
        var reg = regulation.Trim().ToUpperInvariant();
        var br = branch.Trim().ToUpperInvariant();
        var sem = semester.Trim();

        var semCacheKey = $"syllabus:{reg}:{br}:{sem}";

        // 1. Return instantly if this semester is already cached
        if (_cache.TryGetValue(semCacheKey, out SemesterSyllabus? cached))
        {
            return Ok(cached);
        }

        // 2. Also cache the full parsed PDF so asking for 1-2 doesn't re-parse the whole PDF
        var pdfCacheKey = $"pdf:{reg}:{br}";
        if (!_cache.TryGetValue(pdfCacheKey, out List<SubjectSyllabus>? allSubjects) || allSubjects is null)
        {
            var fileName = $"{reg}_{br}.pdf";
            var filePath = Path.Combine(_env.ContentRootPath, "Files", fileName);

            if (!System.IO.File.Exists(filePath))
            {
                return NotFound(new { message = $"PDF not found: {fileName}" });
            }

            using var stream = System.IO.File.OpenRead(filePath);
            allSubjects = _pdfParser.ParseSubjects(stream);

            _cache.Set(pdfCacheKey, allSubjects, TimeSpan.FromHours(24));
        }

        // 3. Filter to just the requested semester (e.g., "1-1")
        var semesterSubjects = allSubjects
            .Where(s => _pdfParser.NormalizeSemesterKey(s.YearSem) == sem)
            .ToList();

        var result = new SemesterSyllabus
        {
            Regulation = reg,
            Branch = br,
            Semester = sem,
            Subjects = semesterSubjects
        };

        _cache.Set(semCacheKey, result, TimeSpan.FromHours(24));
        return Ok(result);
    }
}