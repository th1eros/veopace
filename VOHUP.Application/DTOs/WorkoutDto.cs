namespace VOHUP.Application.DTOs;

public record WorkoutDto(
    Guid Id,
    Guid UserId,
    string Name,
    DateTime Date,
    double PlannedDistanceKm,
    TimeSpan PlannedDuration,
    string Status,
    double? ExecutedDistanceKm,
    TimeSpan? ExecutedDuration,
    string? ExecutedPace,
    int? AvgHeartRate,
    string? ExecutionNotes,
    string? PrescriptionText,
    string? PrescriptionStructureJson
)
{
    public IReadOnlyList<WorkoutSessionDto> Sessions { get; init; } =
        Array.Empty<WorkoutSessionDto>();
}