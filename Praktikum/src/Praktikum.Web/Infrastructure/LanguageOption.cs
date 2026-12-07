namespace Praktikum.Web.Infrastructure;

/// <summary>Език, който потребителят може да избере (код на културата, име на езика и държава).</summary>
public sealed record LanguageOption(string Code, string NativeName, string Country);
