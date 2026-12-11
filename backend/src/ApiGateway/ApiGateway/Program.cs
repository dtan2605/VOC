using System.Net.Http.Headers;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddEnvironmentVariables();
builder.Services.AddOpenApi();
builder.Services.AddHttpClient("gateway-proxy", client =>
{
    client.Timeout = TimeSpan.FromMinutes(10);
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        var origins = builder.Configuration["Gateway:AllowedOrigins"]?
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        if (origins is { Length: > 0 })
        {
            policy.WithOrigins(origins)
                .AllowAnyHeader()
                .AllowAnyMethod();
            return;
        }

        policy.AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

// Enable WebSocket support for proxying
app.UseWebSockets();

// Add WebSocket proxy middleware BEFORE other routes
app.UseWhen(
    context => context.Request.Path.StartsWithSegments("/api/speaking") && 
               context.WebSockets.IsWebSocketRequest,
    appBuilder => appBuilder.UseMiddleware<ApiGateway.Middleware.WebSocketProxyMiddleware>()
);

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("Frontend");

app.MapGet("/health", () => Results.Ok(new { status = "Gateway is running" }));

app.MapMethods("/api/auth/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:AuthService"));

app.MapMethods("/api/user/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:UserService"));

app.MapMethods("/api/vocabulary/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:VocabularyService"));

app.MapMethods("/api/topics/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:VocabularyService"));

app.MapMethods("/api/bands/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:VocabularyService"));

app.MapMethods("/api/grammar/tenses", new[] { "GET" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:GrammarService"));

app.MapMethods("/api/grammar/generate-question", new[] { "POST" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:GrammarAiService"));

app.MapMethods("/api/grammar/generate-batch", new[] { "POST" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:GrammarService"));

app.MapMethods("/api/grammar/check", new[] { "POST" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:GrammarService"));

app.MapMethods("/api/grammar-bands/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:GrammarService"));

app.MapMethods("/api/grammar/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:GrammarService"));

app.MapMethods("/api/learning/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:LearningService"));

app.MapMethods("/api/analytics/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:AnalyticsService"));

app.MapMethods("/api/speaking/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:SpeakingService"));

app.MapMethods("/api/writing/{**catchAll}", new[] { "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS" },
    (HttpContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration) =>
        ProxyRequest(context, httpClientFactory, configuration, "Gateway:Routes:WritingService"));

app.Run();

static async Task ProxyRequest(
    HttpContext context,
    IHttpClientFactory httpClientFactory,
    IConfiguration configuration,
    string routeKey)
{
    var downstreamBase = configuration[routeKey];
    if (string.IsNullOrWhiteSpace(downstreamBase))
    {
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await context.Response.WriteAsJsonAsync(new
        {
            message = $"Gateway route '{routeKey}' is not configured."
        });
        return;
    }

    var targetUri = BuildTargetUri(downstreamBase, context.Request);
    var httpClient = httpClientFactory.CreateClient("gateway-proxy");

    // Buffer the request body so retries can create new content
    byte[]? bodyBytes = null;
    using (var ms = new MemoryStream())
    {
        await context.Request.Body.CopyToAsync(ms);
        if (ms.Length > 0)
        {
            bodyBytes = ms.ToArray();
        }
    }

    // Retrying a non-idempotent request (POST/PATCH/DELETE without an explicit
    // idempotency key) risks creating duplicate side effects downstream - e.g.
    // two speaking sessions from one click if the first response was lost
    // after the write actually succeeded. Only retry when it's safe to.
    var isIdempotentMethod = HttpMethods.IsGet(context.Request.Method)
        || HttpMethods.IsHead(context.Request.Method)
        || HttpMethods.IsOptions(context.Request.Method);
    var hasIdempotencyKey = context.Request.Headers.ContainsKey("Idempotency-Key");
    var maxAttempts = (isIdempotentMethod || hasIdempotencyKey) ? 5 : 1;

    for (var attempt = 1; attempt <= maxAttempts; attempt++)
    {
        using var requestMessage = new HttpRequestMessage(new HttpMethod(context.Request.Method), targetUri);

        // Set content BEFORE copying headers so content-type goes to the right place
        if (bodyBytes != null)
        {
            requestMessage.Content = new ByteArrayContent(bodyBytes);
            if (!string.IsNullOrWhiteSpace(context.Request.ContentType))
            {
                requestMessage.Content.Headers.ContentType = MediaTypeHeaderValue.Parse(context.Request.ContentType);
            }
        }

        CopyHeaders(context, requestMessage);

        try
        {
            using var responseMessage = await httpClient.SendAsync(
                requestMessage,
                HttpCompletionOption.ResponseHeadersRead,
                context.RequestAborted);

            context.Response.StatusCode = (int)responseMessage.StatusCode;

            foreach (var header in responseMessage.Headers)
            {
                context.Response.Headers[header.Key] = header.Value.ToArray();
            }

            foreach (var header in responseMessage.Content.Headers)
            {
                context.Response.Headers[header.Key] = header.Value.ToArray();
            }

            context.Response.Headers.Remove("transfer-encoding");
            await responseMessage.Content.CopyToAsync(context.Response.Body);
            return;
        }
        catch (Exception) when (attempt < maxAttempts)
        {
            await Task.Delay(2000 * attempt, context.RequestAborted);
        }
        catch (Exception ex)
        {
            context.Response.StatusCode = StatusCodes.Status502BadGateway;
            await context.Response.WriteAsJsonAsync(new
            {
                message = $"Cannot reach {routeKey.Replace("Gateway:Routes:", "").Replace("Service", " service")}. The service may be starting up or unavailable.",
                detail = ex.Message
            });
        }
    }
}

static string BuildTargetUri(string downstreamBase, HttpRequest request)
{
    var trimmedBase = downstreamBase.TrimEnd('/');
    var path = request.Path.Value ?? string.Empty;
    var queryString = request.QueryString.HasValue ? request.QueryString.Value : string.Empty;
    return $"{trimmedBase}{path}{queryString}";
}

static void CopyHeaders(HttpContext context, HttpRequestMessage requestMessage)
{
    HashSet<string> skippedHeaders = new(StringComparer.OrdinalIgnoreCase)
    {
        "Host", "Content-Length", "Content-Type", "Transfer-Encoding"
    };

    foreach (var header in context.Request.Headers)
    {
        if (skippedHeaders.Contains(header.Key))
        {
            continue;
        }

        var added = requestMessage.Headers.TryAddWithoutValidation(header.Key, header.Value.ToArray());
        if (!added)
        {
            requestMessage.Content ??= new StreamContent(Stream.Null);
            requestMessage.Content.Headers.TryAddWithoutValidation(header.Key, header.Value.ToArray());
        }
    }
}
