
namespace VOHUP.Domain.Entities;

public class RunnerProfile
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public DateTime? BirthDate { get; set; }
    public double WeightKg { get; set; }
    public double HeightCm { get; set; }
    public double Vo2Max { get; set; }
    public int MaxHeartRate { get; set; }
    public int? AnaerobicThresholdHr { get; set; }
    public string ZoneMethod { get; set; } = "maxHr";

    public ICollection<Vo2MaxRecord> Vo2History { get; set; } = new List<Vo2MaxRecord>();
}
