namespace VOHUP.Domain.Entities;

public class Workout
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public string Name { get; set; } = string.Empty;

    public DateTime Date { get; set; }

    public double PlannedDistanceKm { get; set; }

    public TimeSpan PlannedDuration { get; set; }

    public string Status { get; set; } = "Planned";

    public bool IsDeleted { get; set; }

    public string? PrescriptionText { get; set; }

    public string? PrescriptionStructureJson { get; set; }

    public ICollection<WorkoutSession> Sessions { get; set; } =
        new List<WorkoutSession>();
}