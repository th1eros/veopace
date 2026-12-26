namespace VOHUP.Application.DTOs;

public record CreateWorkoutDto(
    Guid UserId,
    string Name,
    DateTime Date,
    double PlannedDistanceKm,
    TimeSpan PlannedDuration,
    string? PrescriptionText = null,
    string? PrescriptionStructureJson = null
);