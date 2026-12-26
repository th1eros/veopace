using VOHUP.Application.DTOs;

namespace VOHUP.Application.Interfaces;

public interface IActivityFileParser
{
    string Format { get; }

    Task<ParsedActivityData> ParseAsync(
        Stream fileStream,
        CancellationToken cancellationToken = default
    );
}

public record ParsedActivityData(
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
    IReadOnlyList<GpsCoordinateDto> Coordinates
);