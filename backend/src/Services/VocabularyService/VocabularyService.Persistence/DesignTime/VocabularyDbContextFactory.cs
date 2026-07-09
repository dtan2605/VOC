using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace VocabularyService.Persistence;

public sealed class VocabularyDbContextFactory : IDesignTimeDbContextFactory<VocabularyDbContext>
{
    public VocabularyDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<VocabularyDbContext>();
        var connectionString = "Server=TANTRAN\\SQLEXPRESS;Database=voc_vocabulary;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True";
        optionsBuilder.UseSqlServer(connectionString);
        return new VocabularyDbContext(optionsBuilder.Options);
    }
}
