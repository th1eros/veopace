using VOHUP.Application.DTOs;
using VOHUP.Application.Interfaces;
using VOHUP.Domain.Entities;

namespace VOHUP.Application.Services;

public class RunnerProfileService(
    IRunnerProfileRepository repository
) : IRunnerProfileService
{
    public async Task<RunnerVo2Dto?> GetVo2HistoryAsync(Guid userId)
    {
        var profile = await repository.GetByUserIdAsync(userId);

        if (profile == null)
            return null;

        var history = profile.Vo2History
            .OrderByDescending(record => record.RecordedAtUtc)
            .Select(record => new Vo2MaxRecordDto(
                record.Id,
                record.Vo2Max,
                record.RecordedAtUtc,
                record.Source,
                record.Method,
                record.WorkoutSessionId
            ))
            .ToList();

        return new RunnerVo2Dto(
            profile.Vo2Max > 0 ? profile.Vo2Max : null,
            history
        );
    }

    public async Task<RunnerProfileDto?> GetProfileAsync(Guid userId)
    {
        var profile = await repository.GetByUserIdAsync(userId);

        if (profile == null)
            return null;

        var userName = await repository.GetUserNameByIdAsync(userId);

        if (userName == null)
            return null;

        var history = profile.Vo2History
            .OrderByDescending(record => record.RecordedAtUtc)
            .Select(record => new Vo2MaxRecordDto(
                record.Id,
                record.Vo2Max,
                record.RecordedAtUtc,
                record.Source,
                record.Method,
                record.WorkoutSessionId
            ))
            .ToList();

        return new RunnerProfileDto(
            userName,
            profile.BirthDate,
            profile.WeightKg,
            profile.HeightCm,
            profile.Vo2Max > 0 ? profile.Vo2Max : null,
            profile.MaxHeartRate,
            profile.AnaerobicThresholdHr,
            profile.ZoneMethod,
            history
        );
    }

    public async Task<bool> CreateProfileAsync(
        Guid userId,
        CreateRunnerProfileDto dto)
    {
        var existingProfile = await repository.GetByUserIdAsync(userId);

        if (existingProfile != null)
            return false;

        ValidateProfileData(
            dto.WeightKg,
            dto.HeightCm,
            dto.MaxHeartRate,
            dto.AnaerobicThresholdHr,
            dto.ZoneMethod
        );

        var profile = new RunnerProfile
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            BirthDate = dto.BirthDate,
            WeightKg = dto.WeightKg,
            HeightCm = dto.HeightCm,
            MaxHeartRate = dto.MaxHeartRate,
            AnaerobicThresholdHr = dto.AnaerobicThresholdHr,
            ZoneMethod = dto.ZoneMethod
        };

        await repository.AddAsync(profile);

        return true;
    }

    public async Task<bool> UpdateProfileAsync(
        Guid userId,
        UpdateRunnerProfileDto dto)
    {
        var profile = await repository.GetByUserIdAsync(userId);

        if (profile == null)
            return false;

        ValidateProfileData(
            dto.WeightKg,
            dto.HeightCm,
            dto.MaxHeartRate,
            dto.AnaerobicThresholdHr,
            dto.ZoneMethod
        );

        profile.BirthDate = dto.BirthDate;
        profile.WeightKg = dto.WeightKg;
        profile.HeightCm = dto.HeightCm;
        profile.MaxHeartRate = dto.MaxHeartRate;
        profile.AnaerobicThresholdHr = dto.AnaerobicThresholdHr;
        profile.ZoneMethod = dto.ZoneMethod;

        await repository.SaveChangesAsync();

        return true;
    }

    private static void ValidateProfileData(
        double weightKg,
        double heightCm,
        int maxHeartRate,
        int? anaerobicThresholdHr,
        string zoneMethod)
    {
        if (!double.IsFinite(weightKg) || weightKg <= 0)
            throw new ArgumentException("O peso deve ser maior que zero.");

        if (!double.IsFinite(heightCm) || heightCm <= 0)
            throw new ArgumentException("A altura deve ser maior que zero.");

        if (maxHeartRate <= 0)
            throw new ArgumentException("A frequência cardíaca máxima deve ser maior que zero.");

        if (anaerobicThresholdHr.HasValue &&
            (anaerobicThresholdHr.Value <= 0 ||
             anaerobicThresholdHr.Value > maxHeartRate))
            throw new ArgumentException("O limiar anaeróbico deve ser positivo e não pode superar a frequência cardíaca máxima.");

        if (zoneMethod is not ("maxHr" or "threshold"))
            throw new ArgumentException("O método de zonas informado é inválido.");

        if (zoneMethod == "threshold" && !anaerobicThresholdHr.HasValue)
            throw new ArgumentException("O limiar anaeróbico é obrigatório para esse método de zonas.");
    }
}