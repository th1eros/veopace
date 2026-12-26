namespace VOHUP.Application.DTOs;

public record WorkoutSessionDto(
    Guid Id,
    Guid WorkoutId,
    double ActualDistanceKm,
    TimeSpan ActualDuration,
    double AveragePaceMinKm,
    int? AvgHeartRate,
    string? ExecutionNotes,
    DateTime FinishedAt,
    bool IsCooperTest,
    string DistanceCountingMode = "all",
    string StepAdvanceMode = "any"
);