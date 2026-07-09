AnalyticsService
================

Minimal scaffold for Phase 6 analytics service.

Endpoints (placeholders):
- GET /api/analytics/stats?userId=
- GET /api/analytics/streaks?userId=
- GET /api/analytics/mastery?userId=

Run locally:
1. dotnet restore
2. dotnet run

Migrations:
- A manual initial migration has been added under `Migrations/` as a starting point.

Using SQL Server (production):
- The project uses SQL Server via `Microsoft.EntityFrameworkCore.SqlServer`.
- Set env `ANALYTICS_DB` to your SQL Server connection string, for example:

    `Server=TANTRAN\\SQLEXPRESS;Database=voc_analytics;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True`

