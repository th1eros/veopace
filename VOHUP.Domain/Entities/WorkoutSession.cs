namespace VOHUP.Domain.Entities;

public class WorkoutSession
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkoutId { get; set; }
    public double ActualDistanceKm { get; set; }
    public TimeSpan ActualDuration { get; set; }
    public double AveragePaceMinKm { get; set; }
    public int? AvgHeartRate { get; set; }
    public string? ExecutionNotes { get; set; }
    public bool IsCooperTest { get; set; }
    public string DistanceCountingMode { get; set; } = "all";
    public string StepAdvanceMode { get; set; } = "any";
    public DateTime FinishedAt { get; set; } = DateTime.UtcNow;
    public Workout Workout { get; set; } = null!;
    public Route? Route { get; set; }
}