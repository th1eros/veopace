
namespace VOHUP.Application.DTOs;

public record CreateRunnerProfileDto(
    DateTime? BirthDate,
    double WeightKg,
    double HeightCm,
    int MaxHeartRate,
    int? AnaerobicThresholdHr,
    string ZoneMethod = "maxHr"
);
