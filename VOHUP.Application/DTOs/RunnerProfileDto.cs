namespace VOHUP.Application.DTOs;

public record RunnerProfileDto(
    string Name,
    DateTime? BirthDate,
    double WeightKg,
    double HeightCm,
    double? Vo2Max,
    int MaxHeartRate,
    int? AnaerobicThresholdHr,
    string ZoneMethod,
    IReadOnlyList<Vo2MaxRecordDto> Vo2History
);