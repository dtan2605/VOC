namespace AuthService.API.Models;

public sealed class EmailSettings
{
    public string SmtpHost { get; init; } = string.Empty;
    public int SmtpPort { get; init; } = 587;
    public string SmtpUsername { get; init; } = string.Empty;
    public string SmtpPassword { get; init; } = string.Empty;
    public bool UseSsl { get; init; } = true;
    public string FromAddress { get; init; } = string.Empty;
    public string FromName { get; init; } = "VOC - Hybrid VOC";

    // The frontend origin verification links point back to, e.g.
    // The link becomes "{VerificationBaseUrl}/verify-email?token=...".
    public string VerificationBaseUrl { get; init; } = "https://voc-frontend.vercel.app";

    public bool IsConfigured => !string.IsNullOrWhiteSpace(SmtpHost) && !string.IsNullOrWhiteSpace(FromAddress);
}
