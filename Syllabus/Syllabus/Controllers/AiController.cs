using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using Syllabus.Models;
using Syllabus.Services;

namespace Syllabus.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AiController(SyllabusAiService ai, IMemoryCache cache) : ControllerBase
{
    [HttpPost("chat")]
    public async Task<ActionResult<SubjectChatResponse>> Chat(
        [FromBody] SubjectChatRequest req,
        CancellationToken ct)
    {

        var reg = req.Regulation.Trim().ToUpperInvariant();
        var br = req.Branch.Trim().ToUpperInvariant();
        var semCacheKey = $"syllabus:{reg}:{br}:{req.Semester.Trim()}";

        if (!cache.TryGetValue(semCacheKey, out SemesterSyllabus? semester) || semester is null)
            return NotFound(new { message = "Load the semester syllabus first so subject context is cached." });

        var subject = semester.Subjects.FirstOrDefault(s =>
            s.Code.Equals(req.SubjectCode.Trim(), StringComparison.OrdinalIgnoreCase));

        if (subject is null)
            return NotFound(new { message = $"Subject {req.SubjectCode} not found in semester." });

        var reply = await ai.AskAsync(subject, req, ct);
        return Ok(new SubjectChatResponse(reply));
    }
}