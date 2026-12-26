namespace VOHUP.Application.DTOs;

public record ActivityRouteDto(
    Guid Id,
    Guid ActivityId,
    string Name,
    IReadOnlyList<GpsCoordinateDto> Coordinates
);