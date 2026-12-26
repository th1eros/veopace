namespace VOHUP.Application.DTOs;

public record UpdateWorkoutDto(
    string Name,
    DateTime Date,
    double PlannedDistanceKm,
    TimeSpan PlannedDuration,
    string? PrescriptionText = null,
    string? PrescriptionStructureJson = null
);