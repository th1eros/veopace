namespace VOHUP.Application.DTOs;

public record GpsCoordinateDto(
    double Latitude,
    double Longitude,
    double? AccuracyMeters,
    DateTime RecordedAtUtc,
    bool? CountsTowardDistance = null
);

public record UpdateWorkoutExecutionDto(
    double? ExecutedDistanceKm,
    TimeSpan? ExecutedDuration,
    string? ExecutedPace,
    int? AvgHeartRate,
    string? ExecutionNotes,
    bool IsCooperTest = false,
    IReadOnlyList<GpsCoordinateDto>? GpsCoordinates = null,
    string? DistanceCountingMode = null,
    string? StepAdvanceMode = null
);