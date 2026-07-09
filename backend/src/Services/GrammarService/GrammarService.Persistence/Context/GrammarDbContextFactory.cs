using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace GrammarService.Persistence.Context;

public class GrammarDbContextFactory
    : IDesignTimeDbContextFactory<GrammarDbContext>
{
    public GrammarDbContext CreateDbContext(string[] args)
    {
        Console.WriteLine("=== USING DESIGN TIME FACTORY ===");

        var connectionString =
            "Server=TANTRAN\\SQLEXPRESS;Database=voc_grammar;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True";

        var optionsBuilder =
            new DbContextOptionsBuilder<GrammarDbContext>();

        optionsBuilder.UseSqlServer(connectionString);

        return new GrammarDbContext(optionsBuilder.Options);
    }
}