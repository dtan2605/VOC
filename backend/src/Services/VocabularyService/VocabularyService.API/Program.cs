using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using VocabularyService.API.Models;
using VocabularyService.API.Services;
using VocabularyService.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddEnvironmentVariables();

builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection("JwtSettings"));
var jwtSettings = builder.Configuration.GetSection("JwtSettings").Get<JwtSettings>() ?? new JwtSettings();
builder.Services.Configure<AiServiceSettings>(builder.Configuration.GetSection("AiServices"));
var aiServiceSettings = builder.Configuration.GetSection("AiServices").Get<AiServiceSettings>() ?? new AiServiceSettings();

builder.Services.AddDbContext<VocabularyDbContext>(options =>
{
    var connectionString = builder.Configuration.GetConnectionString("VocabularyDatabase");
    if (string.IsNullOrWhiteSpace(connectionString))
    {
        connectionString = "Server=TANTRAN\\SQLEXPRESS;Database=voc_vocabulary;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True";
    }

    options.UseSqlServer(connectionString, sqlServerOptions =>
    {
        sqlServerOptions.EnableRetryOnFailure();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddHealthChecks();
builder.Services.AddHttpClient("nlp-service", client =>
{
    client.BaseAddress = new Uri(aiServiceSettings.NlpServiceBaseUrl);
    client.Timeout = TimeSpan.FromSeconds(30);
});
builder.Services.AddHttpClient("translation-service", client =>
{
    client.BaseAddress = new Uri(aiServiceSettings.TranslationServiceBaseUrl);
    client.Timeout = TimeSpan.FromSeconds(45);
});
builder.Services.AddScoped<IVocabularyAiService, VocabularyAiService>();
builder.Services.AddSingleton<IVocabularyAiEventPublisher, RabbitMqVocabularyAiEventPublisher>();
builder.Services.AddScoped<IUserVocabularyInitializationService, UserVocabularyInitializationService>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("DefaultCors", policy =>
    {
        var allowedOrigins = jwtSettings.AllowedOrigins.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        if (allowedOrigins.Length == 0)
        {
            policy.AllowAnyOrigin()
                .AllowAnyHeader()
                .AllowAnyMethod();
            return;
        }

        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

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

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<VocabularyDbContext>();
    // EnsureCreated() creates tables only if they don't exist.
    // Run database\mssql\init.sql first to create databases and tables.
    dbContext.Database.EnsureCreated();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("DefaultCors");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health");

app.Run();
