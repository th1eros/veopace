namespace VOHUP.Application.DTOs;

public record ActivityDto(
    Guid Id,
    Guid UserId,
    string Source,
    string? FileFormat,
    string? OriginalFileName,
    string SportType,
    DateTime StartedAtUtc,
    TimeSpan? Duration,
    double? DistanceMeters,
    int? AverageHeartRate,
    int? MaximumHeartRate,
    double? AverageCadence,
    double? TotalElevationGainMeters,
    double? Calories,
    string? DeviceManufacturer,
    string? DeviceModel,
    DateTime ImportedAtUtc,
    bool HasRoute
);