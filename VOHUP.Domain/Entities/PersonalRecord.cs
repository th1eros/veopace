namespace VOHUP.Domain.Entities;

public class PersonalRecord {
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string DistanceType { get; set; } = string.Empty;
    public TimeSpan Time { get; set; }
    public DateTime AchievedAt { get; set; }
}