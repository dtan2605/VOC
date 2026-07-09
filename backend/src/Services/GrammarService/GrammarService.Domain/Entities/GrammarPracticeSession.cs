using GrammarService.Domain.Common;

namespace GrammarService.Domain.Entities;

public sealed class GrammarPracticeSession : BaseEntity
{
    public int UserId { get; set; }

    public string TenseId { get; set; } = string.Empty;

    public string TenseName { get; set; } = string.Empty;

    public int TotalQuestions { get; set; }

    public int CorrectAnswers { get; set; }

    public int DurationSeconds { get; set; }

    public string QuestionTypeSummaryJson { get; set; } = "[]";
}
