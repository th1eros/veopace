namespace VOHUP.Domain.Entities;

public class Route
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public Guid? WorkoutSessionId { get; set; }

    public Guid? ActivityId { get; set; }

    public string Name { get; set; } = string.Empty;

    public string GpsCoordinatesJson { get; set; } = string.Empty;

    public Activity? Activity { get; set; }
}