namespace VOHUP.Domain.Entities;

public class Activity
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public string Source { get; set; } = "File";

    public string? SourceActivityId { get; set; }

    public string? FileFormat { get; set; }

    public string? OriginalFileName { get; set; }

    public string? OriginalFileStorageKey { get; set; }

    public string? FileSha256 { get; set; }

    public string SportType { get; set; } = "Running";

    public DateTime StartedAtUtc { get; set; }

    public TimeSpan? Duration { get; set; }

    public double? DistanceMeters { get; set; }

    public int? AverageHeartRate { get; set; }

    public int? MaximumHeartRate { get; set; }

    public double? AverageCadence { get; set; }

    public double? TotalElevationGainMeters { get; set; }

    public double? Calories { get; set; }

    public string? DeviceManufacturer { get; set; }

    public string? DeviceModel { get; set; }

    public DateTime ImportedAtUtc { get; set; } = DateTime.UtcNow;

    public Route? Route { get; set; }
}