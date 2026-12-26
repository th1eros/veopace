
using VOHUP.Domain.Entities;

namespace VOHUP.Application.DTOs;

public record Vo2MaxRecordDto(
    Guid Id,
    double Vo2Max,
    DateTime RecordedAtUtc,
    Vo2MaxSource Source,
    string Method,
    Guid? WorkoutSessionId
);

public record RunnerVo2Dto(
    double? CurrentVo2Max,
    IReadOnlyList<Vo2MaxRecordDto> History
);
