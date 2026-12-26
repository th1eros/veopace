namespace VOHUP.Domain.Entities;

public class TrainingGoal {
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public double InitialValue { get; set; }
    public double TargetValue { get; set; }
    public DateTime Deadline { get; set; }
    public bool IsCompleted { get; set; }
}