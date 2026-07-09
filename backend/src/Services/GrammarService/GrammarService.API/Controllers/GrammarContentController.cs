using GrammarService.Domain.Enums;
using GrammarService.Persistence.Context;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GrammarService.API.Controllers;

[ApiController]
[Route("api/grammar")]
public class GrammarContentController : ControllerBase
{
    private readonly GrammarDbContext _db;

    public GrammarContentController(GrammarDbContext db)
    {
        _db = db;
    }

    [HttpGet("full")]
    public async Task<IActionResult> GetFullGrammar()
    {
        var bands = await _db.GrammarBands
            .OrderBy(b => b.Order)
            .Include(b => b.Topics)
                .ThenInclude(t => t.Lessons)
                    .ThenInclude(l => l.Examples)
            .Include(b => b.Topics)
                .ThenInclude(t => t.Lessons)
                    .ThenInclude(l => l.Exercises)
                        .ThenInclude(ex => ex.Answers)
            .ToListAsync();

        var result = bands.Select(b => new
        {
            id = b.Id,
            key = b.Name.ToLowerInvariant().Replace(" ", "-"),
            name = b.Name,
            description = b.Description,
            order = b.Order,
            topics = b.Topics.Select(t => new
            {
                id = t.Id,
                name = t.Name,
                description = t.Description,
                lessons = t.Lessons.OrderBy(l => l.Difficulty).Select(l => new
                {
                    id = l.Id,
                    title = l.Title,
                    summary = l.Theory,
                    formula = l.Formula,
                    tips = l.Tips,
                    mistakes = l.CommonMistakes,
                    examples = l.Examples.Select(e => $"{e.EnglishSentence} — {e.VietnameseMeaning}").ToList(),
                    exercise = l.Exercises.OrderBy(ex => ex.Difficulty).Select(ex => new
                    {
                        type = ex.Type switch
                        {
                            GrammarExerciseType.MultipleChoice => "MultipleChoice",
                            GrammarExerciseType.FillBlank => "FillBlank",
                            GrammarExerciseType.SentenceCorrection => "SentenceCorrection",
                            GrammarExerciseType.SentenceTransformation => "SentenceTransformation",
                            GrammarExerciseType.Rearrangement => "Rearrangement",
                            GrammarExerciseType.ErrorIdentification => "ErrorIdentification",
                            _ => "FillBlank"
                        },
                        question = ex.Question,
                        hint = ex.Hint,
                        explanation = ex.Explanation,
                        answers = ex.Answers.Select(a => new
                        {
                            answer = a.Answer,
                            isCorrect = a.IsCorrect
                        }).ToList()
                    }).FirstOrDefault()
                }).ToList()
            }).ToList()
        }).ToList();

        return Ok(result);
    }
}
