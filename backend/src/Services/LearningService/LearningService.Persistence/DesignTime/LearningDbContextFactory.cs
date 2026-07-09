using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace LearningService.Persistence;

public sealed class LearningDbContextFactory : IDesignTimeDbContextFactory<LearningDbContext>
{
    public LearningDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<LearningDbContext>();
        var connectionString = "Server=TANTRAN\\SQLEXPRESS;Database=voc_learning;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True";
        optionsBuilder.UseSqlServer(connectionString);
        return new LearningDbContext(optionsBuilder.Options);
    }
}
