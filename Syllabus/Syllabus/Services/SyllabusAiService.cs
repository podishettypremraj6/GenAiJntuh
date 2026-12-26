using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;
using Syllabus.Models;

namespace Syllabus.Services;

public sealed class SyllabusAiService(IChatCompletionService chat)
{
    public async Task<string> AskAsync(
        SubjectSyllabus subject,
        SubjectChatRequest request,
        CancellationToken ct = default)
    {
        var history = new ChatHistory(BuildSystemPrompt(subject));

        if (request.History is not null)
        {
            foreach (var turn in request.History.TakeLast(12))
            {
                if (turn.Role.Equals("assistant", StringComparison.OrdinalIgnoreCase))
                    history.AddAssistantMessage(turn.Content);
                else
                    history.AddUserMessage(turn.Content);
            }
        }

        history.AddUserMessage(request.Message);

        try
        {
            var result = await chat.GetChatMessageContentAsync(history, cancellationToken: ct);
            return result.Content ?? string.Empty;
        }
        catch (HttpOperationException ex)
        {
            throw new InvalidOperationException(
                $"Gemini failed ({(int?)ex.StatusCode} {ex.StatusCode}): {ex.ResponseContent}",
                ex);
        }

    }

    private static string BuildSystemPrompt(SubjectSyllabus s)
    {
        var unitsText = string.Join("\n", s.Units.Select(u =>
            $"- Unit {u.Unit} ({u.Title}): {u.Content}"));

        return $"""
            You are a concise JNTUH academic tutor for {s.Code}: {s.Title} ({s.YearSem}, {s.Credits} credits).
            Ground answers in this syllabus first; clearly note when adding external exam prep details.
            Objectives: {string.Join("; ", s.CourseObjectives)}
            Outcomes: {string.Join("; ", s.CourseOutcomes)}
            Units & Lab Scope:
            {unitsText}
            Textbooks: {string.Join("; ", s.TextBooks)}
            """;
    }
}