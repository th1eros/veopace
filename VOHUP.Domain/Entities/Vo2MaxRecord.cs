
namespace VOHUP.Domain.Entities;

public enum Vo2MaxSource
{
    CooperTest = 1,
    Laboratory = 2
}

public class Vo2MaxRecord
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid RunnerProfileId { get; private set; }
    public Guid? WorkoutSessionId { get; private set; }
    public double Vo2Max { get; private set; }
    public DateTime RecordedAtUtc { get; private set; } = DateTime.UtcNow;
    public Vo2MaxSource Source { get; private set; }
    public string Method { get; private set; } = string.Empty;

    public RunnerProfile RunnerProfile { get; private set; } = null!;
    public WorkoutSession? WorkoutSession { get; private set; }

    protected Vo2MaxRecord()
    {
    }

    public Vo2MaxRecord(
        Guid runnerProfileId,
        double vo2Max,
        Vo2MaxSource source,
        string method,
        Guid? workoutSessionId = null)
    {
        if (runnerProfileId == Guid.Empty)
            throw new ArgumentException("O perfil do atleta é obrigatório.");

        if (vo2Max <= 0 || double.IsNaN(vo2Max) || double.IsInfinity(vo2Max))
            throw new ArgumentException("O VO2 máximo deve ser um valor válido maior que zero.");

        if (string.IsNullOrWhiteSpace(method))
            throw new ArgumentException("O método de avaliação é obrigatório.");

        RunnerProfileId = runnerProfileId;
        WorkoutSessionId = workoutSessionId;
        Vo2Max = vo2Max;
        Source = source;
        Method = method;
        RecordedAtUtc = DateTime.UtcNow;
    }

    public void UpdateResult(double vo2Max)
    {
        if (vo2Max <= 0 || double.IsNaN(vo2Max) || double.IsInfinity(vo2Max))
            throw new ArgumentException("O VO2 máximo deve ser um valor válido maior que zero.");

        Vo2Max = vo2Max;
        RecordedAtUtc = DateTime.UtcNow;
    }
}
