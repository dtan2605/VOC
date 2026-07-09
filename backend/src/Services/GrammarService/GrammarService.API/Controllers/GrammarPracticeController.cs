using System.Collections.Concurrent;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using GrammarService.Domain.Entities;
using GrammarService.Persistence.Context;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GrammarService.API.Controllers;

[Authorize]
[ApiController]
[Route("api/grammar")]
public class GrammarPracticeController : ControllerBase
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private static readonly (string Id, string Name, string Desc, string Group)[] Tenses =
    {
        ("present-simple", "Present Simple", "Habits, routines, and general truths.", "basic"),
        ("present-continuous", "Present Continuous", "Actions happening now or around now.", "basic"),
        ("present-perfect", "Present Perfect", "Experience, recent actions, and results.", "basic"),
        ("present-perfect-continuous", "Present Perfect Continuous", "Actions that started in the past and continue now.", "basic"),
        ("past-simple", "Past Simple", "Completed actions in the past.", "past"),
        ("past-continuous", "Past Continuous", "Actions in progress at a specific moment in the past.", "past"),
        ("past-perfect", "Past Perfect", "An action that happened before another past action.", "past"),
        ("past-perfect-continuous", "Past Perfect Continuous", "An action that continued before another past moment.", "past"),
        ("future-simple", "Future Simple", "Predictions, promises, or instant decisions.", "future"),
        ("going-to", "Going to", "Plans and predictions with evidence.", "future"),
        ("future-continuous", "Future Continuous", "Actions in progress at a specific future time.", "future"),
        ("future-perfect", "Future Perfect", "Actions completed before a future point.", "future"),
        ("future-perfect-continuous", "Future Perfect Continuous", "Actions continuing up to a future point.", "future"),
    };

    private static readonly object[] Groups =
    [
        new { id = "basic", label = "Present Tenses", tenseIds = new[] { "present-simple", "present-continuous", "present-perfect", "present-perfect-continuous" } },
        new { id = "past", label = "Past Tenses", tenseIds = new[] { "past-simple", "past-continuous", "past-perfect", "past-perfect-continuous" } },
        new { id = "future", label = "Future Tenses", tenseIds = new[] { "future-simple", "going-to", "future-continuous", "future-perfect", "future-perfect-continuous" } },
    ];

    private static readonly ConcurrentDictionary<string, List<TenseQuestionFileItem>> QuestionCache = new(StringComparer.OrdinalIgnoreCase);

    private readonly GrammarDbContext _db;
    private readonly IWebHostEnvironment _environment;

    public GrammarPracticeController(GrammarDbContext db, IWebHostEnvironment environment)
    {
        _db = db;
        _environment = environment;
    }

    [HttpGet("tenses")]
    public IActionResult GetTenses()
    {
        var tenses = Tenses.Select(t => new
        {
            id = t.Id,
            name = t.Name,
            desc = t.Desc,
            group = t.Group
        }).ToList();

        return Ok(new { tenses, groups = Groups });
    }

    [HttpPost("generate-batch")]
    public IActionResult GenerateBatch([FromBody] GenerateBatchRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Tense))
        {
            return BadRequest("Tense is required.");
        }

        var count = Math.Clamp(request.Count <= 0 ? 10 : request.Count, 10, 50);
        var questions = string.Equals(request.Tense.Trim(), "all", StringComparison.OrdinalIgnoreCase)
            ? LoadQuestionsForAllTenses()
            : LoadQuestionsForTense(request.Tense);
        if (questions.Count == 0)
        {
            return Ok(new { questions = Array.Empty<ReviewQuestionDto>(), tense = request.Tense, count = 0 });
        }

        var selected = SampleQuestions(questions, count);
        var payload = selected.Select(MapQuestion).ToList();

        return Ok(new
        {
            questions = payload,
            tense = request.Tense,
            count = payload.Count
        });
    }

    [HttpPost("check")]
    public IActionResult Check([FromBody] CheckRequest request)
    {
        var expectedAnswers = request.AcceptedAnswers ?? Array.Empty<string>();
        var normalizedUserAnswer = NormalizeAnswer(request.UserAnswer);
        var matched = expectedAnswers.FirstOrDefault(answer => NormalizeAnswer(answer) == normalizedUserAnswer);
        var isCorrect = matched is not null;

        return Ok(new
        {
            isCorrect,
            matchedAnswer = matched,
            expectedAnswer = expectedAnswers.Length > 0 ? string.Join(" / ", expectedAnswers) : string.Empty,
            normalizedUserAnswer,
            feedback = isCorrect ? "Correct." : "Not quite. Check the target tense and try again.",
            confidence = isCorrect ? 1.0 : 0.0,
            source = "local"
        });
    }

    [HttpPost("practice-sessions")]
    public async Task<IActionResult> SavePracticeSession([FromBody] SavePracticeSessionRequest request, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var tenseId = string.IsNullOrWhiteSpace(request.TenseId) ? string.Empty : request.TenseId.Trim();
        if (string.IsNullOrWhiteSpace(tenseId))
        {
            return BadRequest("TenseId is required.");
        }

        var tenseName = string.IsNullOrWhiteSpace(request.TenseName) ? tenseId : request.TenseName.Trim();
        var totalQuestions = Math.Max(request.TotalQuestions, 0);
        var correctAnswers = Math.Clamp(request.CorrectAnswers, 0, Math.Max(totalQuestions, request.CorrectAnswers));
        var durationSeconds = Math.Max(request.DurationSeconds, 0);
        var summaryJson = JsonSerializer.Serialize(request.QuestionTypeCounts ?? new Dictionary<string, int>(), JsonOptions);

        var session = new GrammarPracticeSession
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            TenseId = tenseId,
            TenseName = tenseName,
            TotalQuestions = totalQuestions,
            CorrectAnswers = correctAnswers,
            DurationSeconds = durationSeconds,
            QuestionTypeSummaryJson = summaryJson,
            CreatedAt = DateTime.UtcNow
        };

        _db.GrammarPracticeSessions.Add(session);
        await _db.SaveChangesAsync(cancellationToken);

        return Ok(MapPracticeSession(session));
    }

    [HttpGet("practice-sessions/summary")]
    public async Task<IActionResult> GetPracticeSummary(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var sessions = await _db.GrammarPracticeSessions
            .AsNoTracking()
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(cancellationToken);

        var recentSessions = sessions
            .Take(6)
            .Select(MapPracticeSession)
            .ToArray();

        var tenseProgress = sessions
            .GroupBy(x => new { x.TenseId, x.TenseName })
            .Select(group =>
            {
                var totalQuestions = group.Sum(x => x.TotalQuestions);
                var correctAnswers = group.Sum(x => x.CorrectAnswers);
                return new GrammarTenseProgressDto
                {
                    TenseId = group.Key.TenseId,
                    TenseName = group.Key.TenseName,
                    TotalSessions = group.Count(),
                    TotalQuestions = totalQuestions,
                    CorrectAnswers = correctAnswers,
                    AverageAccuracy = totalQuestions == 0 ? 0 : Math.Round(correctAnswers * 100.0 / totalQuestions, 1)
                };
            })
            .OrderByDescending(x => x.TotalSessions)
            .ThenByDescending(x => x.AverageAccuracy)
            .ToArray();

        var totalQuestionsAll = sessions.Sum(x => x.TotalQuestions);
        var correctAll = sessions.Sum(x => x.CorrectAnswers);
        var overview = new GrammarPracticeOverviewDto
        {
            TotalSessions = sessions.Count,
            TotalQuestions = totalQuestionsAll,
            CorrectAnswers = correctAll,
            AverageAccuracy = totalQuestionsAll == 0 ? 0 : Math.Round(correctAll * 100.0 / totalQuestionsAll, 1),
            CurrentStudyStreakDays = CalculateStudyStreak(sessions.Select(x => x.CreatedAt)),
            BestStudyStreakDays = CalculateBestStudyStreak(sessions.Select(x => x.CreatedAt)),
            LastPracticedAtUtc = sessions.FirstOrDefault()?.CreatedAt
        };

        return Ok(new GrammarPracticeSummaryResponse
        {
            Overview = overview,
            RecentSessions = recentSessions,
            TenseProgress = tenseProgress
        });
    }

    private List<TenseQuestionFileItem> LoadQuestionsForTense(string tenseId)
    {
        var fileName = $"{tenseId.Replace('-', '_')}.jsonl";
        var filePath = ResolveTenseFile(fileName);
        if (filePath is null)
        {
            return [];
        }

        return QuestionCache.GetOrAdd(filePath, path =>
        {
            var items = new List<TenseQuestionFileItem>();
            foreach (var line in System.IO.File.ReadLines(path))
            {
                if (string.IsNullOrWhiteSpace(line))
                {
                    continue;
                }

                var item = JsonSerializer.Deserialize<TenseQuestionFileItem>(line, JsonOptions);
                if (item is null || string.IsNullOrWhiteSpace(item.Question) || string.IsNullOrWhiteSpace(item.Answer))
                {
                    continue;
                }

                var questionType = NormalizeQuestionType(item.QuestionType);
                if (questionType == "multiple_choice" && (item.Choices is null || item.Choices.Count < 2))
                {
                    continue;
                }

                item.QuestionType = questionType;
                items.Add(item);
            }

            return items;
        });
    }

    private List<TenseQuestionFileItem> LoadQuestionsForAllTenses()
    {
        var all = new List<TenseQuestionFileItem>();
        foreach (var tense in Tenses)
        {
            all.AddRange(LoadQuestionsForTense(tense.Id));
        }

        return all;
    }

    private string? ResolveTenseFile(string fileName)
    {
        var candidates = new List<string>();
        var current = new DirectoryInfo(_environment.ContentRootPath);

        for (var i = 0; i < 8 && current is not null; i++, current = current.Parent)
        {
            candidates.Add(Path.Combine(current.FullName, "data", "grammar_tense_questions_jsonl", fileName));
        }

        foreach (var candidate in candidates)
        {
            if (System.IO.File.Exists(candidate))
            {
                return candidate;
            }
        }

        return null;
    }

    private static List<TenseQuestionFileItem> SampleQuestions(List<TenseQuestionFileItem> questions, int count)
    {
        var real = questions
            .Where(q => q.IsSynthetic != true)
            .OrderByDescending(q => q.QualityScore ?? 0.0)
            .ThenBy(q => q.Id)
            .ToList();

        var synthetic = questions
            .Where(q => q.IsSynthetic == true)
            .OrderByDescending(q => q.QualityScore ?? 0.0)
            .ThenBy(q => q.Id)
            .ToList();

        Shuffle(real);
        Shuffle(synthetic);

        var selected = new List<TenseQuestionFileItem>(count);
        selected.AddRange(real.Take(count));

        if (selected.Count < count)
        {
            selected.AddRange(synthetic.Take(count - selected.Count));
        }

        if (selected.Count < count)
        {
            var pool = questions.ToList();
            Shuffle(pool);
            while (selected.Count < count && pool.Count > 0)
            {
                selected.Add(pool[selected.Count % pool.Count]);
            }
        }

        return selected.Take(count).ToList();
    }

    private static ReviewQuestionDto MapQuestion(TenseQuestionFileItem item)
    {
        var choices = item.Choices?.Where(choice => !string.IsNullOrWhiteSpace(choice)).Select(choice => choice.Trim()).ToList() ?? [];
        var answer = item.Answer?.Trim() ?? string.Empty;
        var questionType = NormalizeQuestionType(item.QuestionType);
        var baseVerb = item.BaseVerb ?? string.Empty;
        var answerIndex = item.AnswerIndex ?? choices.FindIndex(choice => NormalizeAnswer(choice) == NormalizeAnswer(answer));
        if (questionType == "fill_in_blank")
        {
            answerIndex = choices.Count > 0 ? answerIndex : -1;
        }
        else if (answerIndex < 0)
        {
            answerIndex = 0;
        }

        var hint = questionType switch
        {
            "fill_in_blank" => item.FocusType?.Trim() switch
            {
                "auxiliary" => "Type the missing auxiliary verb.",
                "auxiliary_2" => "Type the missing second auxiliary.",
                "verb_form" => "Type the missing verb form.",
                _ => "Type the missing word or phrase.",
            },
            _ => item.FocusType?.Trim() switch
            {
                "auxiliary" => "Choose the correct auxiliary verb.",
                "auxiliary_2" => "Choose the second auxiliary in the structure.",
                "verb_form" => "Choose the correct verb form for this tense.",
                _ => "Identify the correct tense structure.",
            },
        };

        var explanation = !string.IsNullOrWhiteSpace(item.SourceSentence)
            ? $"Based on the source sentence: {item.SourceSentence.Trim()}"
            : questionType == "fill_in_blank"
                ? "Type the missing word or phrase that matches the tense structure."
                : "Select the answer that matches the tense structure.";

        return new ReviewQuestionDto
        {
            Id = item.Id ?? string.Empty,
            Question = item.Question?.Trim() ?? string.Empty,
            Hint = hint,
            Explanation = explanation,
            Choices = choices,
            AnswerIndex = answerIndex,
            Answer = answer,
            Tense = item.Tense?.Trim() ?? string.Empty,
            FocusType = item.FocusType?.Trim() ?? string.Empty,
            SourceSentence = item.SourceSentence?.Trim() ?? string.Empty,
            BaseVerb = baseVerb,
            QuestionType = questionType,
            IsSynthetic = item.IsSynthetic ?? false,
            QualityScore = item.QualityScore ?? 0.0
        };
    }

    private static string NormalizeAnswer(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return string.Empty;
        }

        var lowered = value.Trim().ToLowerInvariant();
        var filtered = new string(lowered.Where(ch => !char.IsPunctuation(ch)).ToArray());
        return string.Join(' ', filtered.Split(' ', StringSplitOptions.RemoveEmptyEntries));
    }

    private static string NormalizeQuestionType(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return "multiple_choice";
        }

        var normalized = value.Trim().ToLowerInvariant().Replace("-", "_").Replace(" ", "");
        return normalized switch
        {
            "fill_in_blank" => "fill_in_blank",
            "fillblank" => "fill_in_blank",
            "multiplechoice" => "multiple_choice",
            "multiple_choice" => "multiple_choice",
            _ => normalized,
        };
    }

    private static void Shuffle<T>(IList<T> items)
    {
        for (var i = items.Count - 1; i > 0; i--)
        {
            var j = Random.Shared.Next(i + 1);
            (items[i], items[j]) = (items[j], items[i]);
        }
    }

    private static GrammarPracticeSessionDto MapPracticeSession(GrammarPracticeSession session)
    {
        var totalQuestions = Math.Max(session.TotalQuestions, 0);
        var accuracy = totalQuestions == 0 ? 0 : Math.Round(session.CorrectAnswers * 100.0 / totalQuestions, 1);

        return new GrammarPracticeSessionDto
        {
            Id = session.Id,
            TenseId = session.TenseId,
            TenseName = session.TenseName,
            TotalQuestions = session.TotalQuestions,
            CorrectAnswers = session.CorrectAnswers,
            Accuracy = accuracy,
            DurationSeconds = session.DurationSeconds,
            CreatedAtUtc = session.CreatedAt,
            QuestionTypeSummary = JsonSerializer.Deserialize<Dictionary<string, int>>(session.QuestionTypeSummaryJson, JsonOptions)
                ?? new Dictionary<string, int>()
        };
    }

    private bool TryGetUserId(out int userId)
    {
        userId = 0;
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        return !string.IsNullOrWhiteSpace(userIdClaim) && int.TryParse(userIdClaim, out userId);
    }

    private static int CalculateStudyStreak(IEnumerable<DateTime> createdAtUtc)
    {
        var distinctDays = createdAtUtc
            .Select(x => DateOnly.FromDateTime(x))
            .Distinct()
            .OrderByDescending(x => x)
            .ToList();

        if (distinctDays.Count == 0)
        {
            return 0;
        }

        var current = DateOnly.FromDateTime(DateTime.UtcNow);
        if (distinctDays[0] != current && distinctDays[0] != current.AddDays(-1))
        {
            return 0;
        }

        var streak = 1;
        var day = distinctDays[0];
        for (var i = 1; i < distinctDays.Count; i++)
        {
            if (distinctDays[i] != day.AddDays(-1))
            {
                break;
            }

            streak++;
            day = distinctDays[i];
        }

        return streak;
    }

    private static int CalculateBestStudyStreak(IEnumerable<DateTime> createdAtUtc)
    {
        var days = createdAtUtc
            .Select(x => DateOnly.FromDateTime(x))
            .Distinct()
            .OrderBy(x => x)
            .ToList();

        if (days.Count == 0)
        {
            return 0;
        }

        var best = 1;
        var streak = 1;
        for (var i = 1; i < days.Count; i++)
        {
            if (days[i] == days[i - 1].AddDays(1))
            {
                streak++;
                best = Math.Max(best, streak);
            }
            else
            {
                streak = 1;
            }
        }

        return best;
    }

    private sealed class TenseQuestionFileItem
    {
        [JsonPropertyName("id")]
        public string? Id { get; set; }

        [JsonPropertyName("question")]
        public string? Question { get; set; }

        [JsonPropertyName("answer")]
        public string? Answer { get; set; }

        [JsonPropertyName("answer_index")]
        public int? AnswerIndex { get; set; }

        [JsonPropertyName("choices")]
        public List<string>? Choices { get; set; }

        [JsonPropertyName("question_type")]
        public string? QuestionType { get; set; }

        [JsonPropertyName("tense")]
        public string? Tense { get; set; }

        [JsonPropertyName("focus_type")]
        public string? FocusType { get; set; }

        [JsonPropertyName("source_sentence")]
        public string? SourceSentence { get; set; }

        [JsonPropertyName("is_synthetic")]
        public bool? IsSynthetic { get; set; }

        [JsonPropertyName("quality_score")]
        public double? QualityScore { get; set; }

        public Dictionary<string, object?>? Metadata
        {
            get; set;
        }

        [JsonIgnore]
        public string? BaseVerb =>
            Metadata is not null && Metadata.TryGetValue("base_verb", out var value) ? value?.ToString() : null;
    }

    private sealed class ReviewQuestionDto
    {
        public string Id { get; set; } = string.Empty;
        public string Question { get; set; } = string.Empty;
        public string Hint { get; set; } = string.Empty;
        public string Explanation { get; set; } = string.Empty;
        public IReadOnlyList<string> Choices { get; set; } = Array.Empty<string>();
        public int AnswerIndex { get; set; }
        public string Answer { get; set; } = string.Empty;
        public string Tense { get; set; } = string.Empty;
        public string FocusType { get; set; } = string.Empty;
        public string SourceSentence { get; set; } = string.Empty;
        public string BaseVerb { get; set; } = string.Empty;
        public string QuestionType { get; set; } = "multiple-choice";
        public bool IsSynthetic { get; set; }
        public double QualityScore { get; set; }
    }

    public sealed class GenerateBatchRequest
    {
        public string Tense { get; set; } = string.Empty;
        public int Count { get; set; } = 10;
    }

    public sealed class CheckRequest
    {
        public string? UserAnswer { get; set; }
        public string[]? AcceptedAnswers { get; set; }
    }

    public sealed class SavePracticeSessionRequest
    {
        public string TenseId { get; set; } = string.Empty;
        public string TenseName { get; set; } = string.Empty;
        public int TotalQuestions { get; set; }
        public int CorrectAnswers { get; set; }
        public int DurationSeconds { get; set; }
        public Dictionary<string, int>? QuestionTypeCounts { get; set; }
    }

    public sealed class GrammarPracticeSessionDto
    {
        public Guid Id { get; set; }
        public string TenseId { get; set; } = string.Empty;
        public string TenseName { get; set; } = string.Empty;
        public int TotalQuestions { get; set; }
        public int CorrectAnswers { get; set; }
        public double Accuracy { get; set; }
        public int DurationSeconds { get; set; }
        public DateTime CreatedAtUtc { get; set; }
        public Dictionary<string, int> QuestionTypeSummary { get; set; } = new();
    }

    public sealed class GrammarTenseProgressDto
    {
        public string TenseId { get; set; } = string.Empty;
        public string TenseName { get; set; } = string.Empty;
        public int TotalSessions { get; set; }
        public int TotalQuestions { get; set; }
        public int CorrectAnswers { get; set; }
        public double AverageAccuracy { get; set; }
    }

    public sealed class GrammarPracticeOverviewDto
    {
        public int TotalSessions { get; set; }
        public int TotalQuestions { get; set; }
        public int CorrectAnswers { get; set; }
        public double AverageAccuracy { get; set; }
        public int CurrentStudyStreakDays { get; set; }
        public int BestStudyStreakDays { get; set; }
        public DateTime? LastPracticedAtUtc { get; set; }
    }

    public sealed class GrammarPracticeSummaryResponse
    {
        public GrammarPracticeOverviewDto Overview { get; set; } = new();
        public IReadOnlyCollection<GrammarPracticeSessionDto> RecentSessions { get; set; } = Array.Empty<GrammarPracticeSessionDto>();
        public IReadOnlyCollection<GrammarTenseProgressDto> TenseProgress { get; set; } = Array.Empty<GrammarTenseProgressDto>();
    }
}
