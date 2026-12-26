using System.Text;
using System.Text.RegularExpressions;
using Syllabus.Interface;
using Syllabus.Models;
using UglyToad.PdfPig;
using UglyToad.PdfPig.DocumentLayoutAnalysis.TextExtractor;

namespace Syllabus.Services;

public sealed class PdfParserService : IPdfParserService
{
    private static readonly Regex SubjectHeaderRegex = new(
        @"^(?<code>[A-Z0-9]{5,8})\s*:\s*(?<title>[^\n]+)",
        RegexOptions.Multiline | RegexOptions.Compiled);

    private static readonly Regex YearSemRegex = new(
        @"(?<ys>B\.Tech\.\s+(?:[IVX]+|\d)(?:st|nd|rd|th)?\s+Year\s+(?:[IVX]+|\d)(?:st|nd|rd|th)?\s+Sem\.?)",
        RegexOptions.IgnoreCase | RegexOptions.Compiled);

    private static readonly Regex CreditsRegex = new(
        @"L\s+T\s+P\s+C\s+\d+\s+\d+\s+\d+\s+(?<c>\d+)",
        RegexOptions.Singleline | RegexOptions.Compiled);

    private static readonly Regex UnitHeaderRegex = new(
        @"^UNIT\s*-\s*(?<unit>[IVX]+|\d+)\s*(?::|\s*-)?\s*(?<title>[^\n]*?)(?:\s+(?<hours>\d+\s*L))?\s*$",
        RegexOptions.Multiline | RegexOptions.IgnoreCase | RegexOptions.Compiled);

    private static readonly Regex HorizontalWhitespaceRegex = new(
        @"[ \t]+",
        RegexOptions.Compiled);

    private static readonly Regex MultiNewlineRegex = new(
        @"\n{3,}",
        RegexOptions.Compiled);

    private static readonly Regex WhitespaceRegex = new(
        @"\s+",
        RegexOptions.Compiled);

    public string ExtractRawText(Stream pdfStream)
    {
        var sb = new StringBuilder();
        using var document = PdfDocument.Open(pdfStream);
        foreach (var page in document.GetPages())
        {
            sb.AppendLine(ContentOrderTextExtractor.GetText(page));
        }
        return sb.ToString();
    }

    public List<SubjectSyllabus> ParseSubjects(Stream pdfStream)
    {
        var raw = ExtractRawText(pdfStream);
        var normalized = NormalizeText(raw);
        var cleaned = CleanHeadersAndFooters(normalized);

        var matches = SubjectHeaderRegex.Matches(cleaned);
        var subjects = new List<SubjectSyllabus>();

        const string unitOrBooksStop =
            @"(?:^|\n)\s*UNIT\s*-\s*(?:[IVX]+|\d+)\b|(?:^|\n)\s*(?:TEXT|REFERENCE)\s+BOOKS?\s*:|\z";

        for (int i = 0; i < matches.Count; i++)
        {
            var match = matches[i];
            int start = match.Index;
            int end = (i + 1 < matches.Count) ? matches[i + 1].Index : cleaned.Length;
            string block = cleaned[start..end].Trim();

            var subject = new SubjectSyllabus
            {
                Code = match.Groups["code"].Value.Trim(),
                Title = match.Groups["title"].Value.Trim()
            };

            var yearSemMatch = YearSemRegex.Match(block);
            if (yearSemMatch.Success)
            {
                subject.YearSem = yearSemMatch.Groups["ys"].Value.Trim();
            }

            var creditsMatch = CreditsRegex.Match(block);
            if (creditsMatch.Success && int.TryParse(creditsMatch.Groups["c"].Value, out int credits))
            {
                subject.Credits = credits;
            }

            subject.PreRequisites = ExtractSection(
                block,
                @"Pre-?requisites\s*:",
                $@"Course\s+Objectives?\s*:|{unitOrBooksStop}")
                .Replace("\n", " ")
                .Trim();

            var objText = ExtractSection(
                block,
                @"Course\s+Objectives?\s*:(?:\s*To\s+learn)?",
                $@"Course\s+Outcomes?\s*:|{unitOrBooksStop}");
            subject.CourseObjectives = SplitListItems(objText);

            var outText = ExtractSection(
                block,
                @"Course\s+Outcomes?\s*:(?:[^\n]*able\s+to)?",
                unitOrBooksStop);
            subject.CourseOutcomes = SplitListItems(outText);

            subject.Units = ExtractUnits(block);
            if (subject.Units.Count == 0)
            {
                subject.Units = ExtractLabFallback(block);
            }

            var tbText = ExtractSection(
                block,
                @"(?:^|\n)\s*TEXT\s+BOOKS?\s*:",
                @"(?:^|\n)\s*REFERENCE\s+BOOKS?\s*:|\z");
            subject.TextBooks = SplitNumberedBooks(tbText);

            var rbText = ExtractSection(
                block,
                @"(?:^|\n)\s*REFERENCE\s+BOOKS?\s*:",
                @"\z");
            subject.ReferenceBooks = SplitNumberedBooks(rbText);

            subjects.Add(subject);
        }

        return subjects;
    }

    public string NormalizeSemesterKey(string yearSem)
    {
        var match = Regex.Match(
            yearSem,
            @"(?<yr>[IVX]+|\d)\s*(?:st|nd|rd|th)?\s*Year\s+(?<sem>[IVX]+|\d)\s*(?:st|nd|rd|th)?\s*Sem",
            RegexOptions.IgnoreCase);

        if (!match.Success) return "unclassified";

        return $"{RomanToNumber(match.Groups["yr"].Value)}-{RomanToNumber(match.Groups["sem"].Value)}";
    }

    private static string RomanToNumber(string value) => value.ToUpperInvariant() switch
    {
        "I" or "1" => "1",
        "II" or "2" => "2",
        "III" or "3" => "3",
        "IV" or "4" => "4",
        "V" or "5" => "5",
        "VI" or "6" => "6",
        _ => value
    };

    private static string NormalizeText(string raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;

        var text = raw
            .Replace("\r\n", "\n")
            .Replace('\r', '\n')
            .Replace('\u2013', '-')
            .Replace('\u2014', '-')
            .Replace('\u2018', '\'')
            .Replace('\u2019', '\'')
            .Replace('\u201C', '"')
            .Replace('\u201D', '"')
            .Replace('\u00A0', ' ');

        text = HorizontalWhitespaceRegex.Replace(text, " ");
        text = MultiNewlineRegex.Replace(text, "\n\n");
        return text.Trim();
    }

    private static string CleanHeadersAndFooters(string text)
    {
        text = Regex.Replace(
            text,
            @"R\d{2}\s+B\.Tech\.[^\n]*Syllabus\s*(?:\n\s*JNTU\s+Hyderabad)?",
            "",
            RegexOptions.IgnoreCase);
        text = Regex.Replace(text, @"^\s*Page\s+\d+\s+of\s+\d+\s*$", "", RegexOptions.Multiline | RegexOptions.IgnoreCase);
        text = Regex.Replace(text, @"^\s*JNTU\s+Hyderabad\s*$", "", RegexOptions.Multiline | RegexOptions.IgnoreCase);
        return text;
    }

    private static List<UnitSyllabus> ExtractUnits(string block)
    {
        var units = new List<UnitSyllabus>();
        var matches = UnitHeaderRegex.Matches(block);

        for (int i = 0; i < matches.Count; i++)
        {
            var m = matches[i];
            int contentStart = m.Index + m.Length;
            int contentEnd;

            if (i + 1 < matches.Count)
            {
                contentEnd = matches[i + 1].Index;
            }
            else
            {
                var nextSection = Regex.Match(
                    block[contentStart..],
                    @"(?:^|\n)\s*(?:TEXT|REFERENCE)\s+BOOKS?\s*:",
                    RegexOptions.IgnoreCase);
                contentEnd = nextSection.Success ? contentStart + nextSection.Index : block.Length;
            }

            string content = WhitespaceRegex.Replace(block[contentStart..contentEnd], " ").Trim();

            units.Add(new UnitSyllabus
            {
                Unit = m.Groups["unit"].Value.Trim(),
                Title = m.Groups["title"].Value.Trim(),
                Hours = m.Groups["hours"].Value.Trim(),
                Content = content
            });
        }

        return units;
    }

    private static List<UnitSyllabus> ExtractLabFallback(string block)
    {
        var match = Regex.Match(
            block,
            @"(?:LIST\s+OF\s+EXPERIMENTS|EXPERIMENTS|LAB\s+EXPERIMENTS)\s*:?(.*?)(?=(?:^|\n)\s*(?:TEXT|REFERENCE)\s+BOOKS?\s*:|\z)",
            RegexOptions.Singleline | RegexOptions.IgnoreCase);

        if (!match.Success) return [];

        string content = WhitespaceRegex.Replace(match.Groups[1].Value, " ").Trim();
        if (string.IsNullOrWhiteSpace(content)) return [];

        return
        [
            new UnitSyllabus
            {
                Unit = "LAB",
                Title = "List of Experiments",
                Hours = string.Empty,
                Content = content
            }
        ];
    }

    private static string ExtractSection(string block, string startPattern, string endPattern)
    {
        var match = Regex.Match(
            block,
            $"{startPattern}(.*?)(?={endPattern})",
            RegexOptions.Singleline | RegexOptions.IgnoreCase);
        return match.Success ? match.Groups[1].Value.Trim() : string.Empty;
    }

    private static List<string> SplitListItems(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];

        var prepared = Regex.Replace(text, @"[•\u2022\uF0B7]", "\n");
        prepared = Regex.Replace(prepared, @"(?:^|\n)\s*\d+[\.)]\s+", "\n");

        return prepared
            .Split('\n', StringSplitOptions.RemoveEmptyEntries)
            .Select(line => WhitespaceRegex.Replace(line, " ").Trim())
            .Where(line => line.Length > 2)
            .ToList();
    }

    private static List<string> SplitNumberedBooks(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];

        var lines = text.Split('\n', StringSplitOptions.RemoveEmptyEntries);
        var items = new List<string>();

        foreach (var rawLine in lines)
        {
            var line = WhitespaceRegex.Replace(rawLine, " ").Trim();
            if (string.IsNullOrWhiteSpace(line)) continue;

            bool startsNewEntry = Regex.IsMatch(line, @"^\d+[\.)]\s+");
            if (startsNewEntry || items.Count == 0)
            {
                items.Add(line);
            }
            else
            {
                items[^1] = $"{items[^1]} {line}";
            }
        }

        return items;
    }
}