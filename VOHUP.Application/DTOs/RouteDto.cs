namespace VOHUP.Application.DTOs;

public record RouteDto(
    Guid Id,
    Guid WorkoutSessionId,
    string Name,
    IReadOnlyList<GpsCoordinateDto> Coordinates
);