using GrammarService.Persistence.Context;
using GrammarService.Persistence.DependencyInjection;
using GrammarService.API.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddEnvironmentVariables();

builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection("JwtSettings"));
var jwtSettings = builder.Configuration.GetSection("JwtSettings").Get<JwtSettings>() ?? new JwtSettings();

var connectionString = builder.Configuration.GetConnectionString("GrammarDatabase");
if (string.IsNullOrWhiteSpace(connectionString))
{
    connectionString = "Server=host.docker.internal,1433;Database=voc_grammar;User Id=voc_app;Password=VocApp@2024!;TrustServerCertificate=True;MultipleActiveResultSets=True";
}

builder.Services.AddDbContext<GrammarDbContext>(options =>
{
    options.UseSqlServer(connectionString, sql =>
    {
        sql.EnableRetryOnFailure();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var key = Encoding.UTF8.GetBytes(jwtSettings.Secret);
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(key),
        ValidateIssuer = true,
        ValidIssuer = jwtSettings.Issuer,
        ValidateAudience = true,
        ValidAudience = jwtSettings.Audience,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromSeconds(30)
    };
});

builder.Services.AddAuthorization();

builder.Services.AddCors(options =>
{
    options.AddPolicy("DefaultCors", policy =>
    {
        policy.AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddPersistence();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<GrammarDbContext>();
    dbContext.Database.EnsureCreated();
    dbContext.Database.ExecuteSqlRaw("""
IF OBJECT_ID(N'[dbo].[GrammarPracticeSessions]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[GrammarPracticeSessions](
        [Id] uniqueidentifier NOT NULL,
        [UserId] int NOT NULL,
        [TenseId] nvarchar(80) NOT NULL,
        [TenseName] nvarchar(180) NOT NULL,
        [TotalQuestions] int NOT NULL,
        [CorrectAnswers] int NOT NULL,
        [DurationSeconds] int NOT NULL,
        [QuestionTypeSummaryJson] nvarchar(max) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        CONSTRAINT [PK_GrammarPracticeSessions] PRIMARY KEY CLUSTERED ([Id] ASC)
    );

    CREATE INDEX [IX_GrammarPracticeSessions_UserId_CreatedAt] ON [dbo].[GrammarPracticeSessions] ([UserId], [CreatedAt]);
    CREATE INDEX [IX_GrammarPracticeSessions_UserId_TenseId] ON [dbo].[GrammarPracticeSessions] ([UserId], [TenseId]);
END
""");
}

app.UseCors("DefaultCors");
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.MapControllers();

app.Run();
