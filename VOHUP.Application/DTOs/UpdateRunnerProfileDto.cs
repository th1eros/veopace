namespace VOHUP.Application.DTOs;

public record UpdateRunnerProfileDto(
    DateTime? BirthDate,
    double WeightKg,
    double HeightCm,
    int MaxHeartRate,
    int? AnaerobicThresholdHr,
    string ZoneMethod
);