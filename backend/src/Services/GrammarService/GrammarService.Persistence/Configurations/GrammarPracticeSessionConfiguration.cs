using GrammarService.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace GrammarService.Persistence.Configurations;

public sealed class GrammarPracticeSessionConfiguration
    : IEntityTypeConfiguration<GrammarPracticeSession>
{
    public void Configure(EntityTypeBuilder<GrammarPracticeSession> builder)
    {
        builder.ToTable("GrammarPracticeSessions");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.TenseId)
            .HasMaxLength(80)
            .IsRequired();

        builder.Property(x => x.TenseName)
            .HasMaxLength(180)
            .IsRequired();

        builder.Property(x => x.QuestionTypeSummaryJson)
            .HasColumnType("nvarchar(max)")
            .IsRequired();

        builder.HasIndex(x => new { x.UserId, x.CreatedAt });
        builder.HasIndex(x => new { x.UserId, x.TenseId });
    }
}
