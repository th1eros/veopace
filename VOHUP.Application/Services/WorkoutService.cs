using System.Text.Json;
using VOHUP.Application.DTOs;
using VOHUP.Application.Interfaces;
using VOHUP.Domain.Entities;

namespace VOHUP.Application.Services;

public class WorkoutService(
    IWorkoutRepository repository,
    IRunnerProfileRepository runnerProfileRepository
) : IWorkoutService
{
    private const int MaxGpsCoordinates = 5000;
    private const double EarthRadiusKm = 6371.0;
    private const double MaxGpsSpeedKmh = 40.0;
    private const double MaxGpsAccuracyAllowanceMeters = 100.0;

    private const string DistanceModeAll = "all";
    private const string DistanceModeRunStepsOnly = "runStepsOnly";
    private const string StepAdvanceAny = "any";
    private const string StepAdvanceAll = "all";

    private static string FormatPace(double pace)
    {
        var seconds = (int)Math.Round(pace * 60);
        return $"{seconds / 60:00}:{seconds % 60:00}";
    }

    private static WorkoutSessionDto ToSessionDto(WorkoutSession session) =>
        new(
            session.Id,
            session.WorkoutId,
            session.ActualDistanceKm,
            session.ActualDuration,
            session.AveragePaceMinKm,
            session.AvgHeartRate,
            session.ExecutionNotes,
            session.FinishedAt,
            session.IsCooperTest,
            session.DistanceCountingMode,
            session.StepAdvanceMode
        );

    private static WorkoutDto ToDto(Workout workout)
    {
        var sessions = workout.Sessions.OrderByDescending(s => s.FinishedAt).ToList();
        var latest = sessions.FirstOrDefault();

        return new WorkoutDto(
            workout.Id,
            workout.UserId,
            workout.Name,
            workout.Date,
            workout.PlannedDistanceKm,
            workout.PlannedDuration,
            workout.Status,
            latest?.ActualDistanceKm,
            latest?.ActualDuration,
            latest == null ? null : FormatPace(latest.AveragePaceMinKm),
            latest?.AvgHeartRate,
            latest?.ExecutionNotes,
            workout.PrescriptionText,
            workout.PrescriptionStructureJson
        )
        {
            Sessions = sessions.Select(ToSessionDto).ToList()
        };
    }

    private static string ValidateDistanceMode(string? mode)
    {
        var value = mode ?? DistanceModeAll;

        if (value != DistanceModeAll && value != DistanceModeRunStepsOnly)
            throw new ArgumentException("Modalidade de contagem de distância inválida.");

        return value;
    }

    private static string ValidateStepAdvanceMode(string? mode)
    {
        var value = mode ?? StepAdvanceAny;

        if (value != StepAdvanceAny && value != StepAdvanceAll)
            throw new ArgumentException("Modalidade de avanço das etapas inválida.");

        return value;
    }

    private static double DegreesToRadians(double degrees) =>
        degrees * Math.PI / 180;

    private static double CalculateSegmentDistanceKm(
        GpsCoordinateDto previous,
        GpsCoordinateDto current
    )
    {
        var lat1 = DegreesToRadians(previous.Latitude);
        var lat2 = DegreesToRadians(current.Latitude);
        var deltaLat = DegreesToRadians(current.Latitude - previous.Latitude);
        var deltaLon = DegreesToRadians(current.Longitude - previous.Longitude);

        var a =
            Math.Pow(Math.Sin(deltaLat / 2), 2) +
            Math.Cos(lat1) * Math.Cos(lat2) *
            Math.Pow(Math.Sin(deltaLon / 2), 2);

        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));

        return EarthRadiusKm * c;
    }

    private static void ValidateGpsSpeed(
        GpsCoordinateDto previous,
        GpsCoordinateDto current,
        double segmentDistanceKm
    )
    {
        var elapsedHours =
            (current.RecordedAtUtc - previous.RecordedAtUtc).TotalHours;

        var accuracyAllowanceMeters = Math.Min(
            (previous.AccuracyMeters ?? 0) + (current.AccuracyMeters ?? 0),
            MaxGpsAccuracyAllowanceMeters
        );

        var maximumDistanceKm =
            MaxGpsSpeedKmh * elapsedHours + accuracyAllowanceMeters / 1000;

        if (segmentDistanceKm > maximumDistanceKm)
            throw new ArgumentException(
                "O percurso contém um deslocamento incompatível com a velocidade máxima permitida de 40 km/h."
            );
    }

    private static double CalculateDistanceKm(
        IReadOnlyList<GpsCoordinateDto> coordinates,
        string distanceMode
    )
    {
        if (coordinates.Count < 2)
            throw new ArgumentException(
                "O percurso GPS precisa possuir pelo menos dois pontos."
            );

        if (coordinates.Count > MaxGpsCoordinates)
            throw new ArgumentException(
                "O percurso ultrapassa o limite de pontos GPS permitido."
            );

        double totalDistance = 0;
        var countedSegments = 0;

        for (var i = 0; i < coordinates.Count; i++)
        {
            var point = coordinates[i];

            if (!double.IsFinite(point.Latitude) ||
                !double.IsFinite(point.Longitude) ||
                point.Latitude is < -90 or > 90 ||
                point.Longitude is < -180 or > 180)
            {
                throw new ArgumentException(
                    "O percurso contém coordenadas GPS inválidas."
                );
            }

            if (point.AccuracyMeters.HasValue &&
                (!double.IsFinite(point.AccuracyMeters.Value) ||
                 point.AccuracyMeters.Value <= 0))
            {
                throw new ArgumentException(
                    "A precisão GPS informada é inválida."
                );
            }

            if (point.RecordedAtUtc.Kind != DateTimeKind.Utc)
                throw new ArgumentException(
                    "Os horários dos pontos GPS devem estar em UTC."
                );

            if (i == 0)
                continue;

            var previous = coordinates[i - 1];

            if (point.RecordedAtUtc <= previous.RecordedAtUtc)
                throw new ArgumentException(
                    "Os horários dos pontos GPS devem estar em ordem cronológica."
                );

            var segmentDistanceKm =
                CalculateSegmentDistanceKm(previous, point);

            ValidateGpsSpeed(previous, point, segmentDistanceKm);

            var shouldCount =
                distanceMode == DistanceModeAll ||
                point.CountsTowardDistance == true;

            if (!shouldCount)
                continue;

            totalDistance += segmentDistanceKm;
            countedSegments++;
        }

        if (countedSegments == 0 ||
            !double.IsFinite(totalDistance) ||
            totalDistance <= 0)
        {
            throw new ArgumentException(
                "O percurso GPS não produziu uma distância válida para a modalidade selecionada."
            );
        }

        return Math.Round(totalDistance, 3);
    }

    private static double ValidateExecution(UpdateWorkoutExecutionDto dto)
    {
        if (!dto.ExecutedDuration.HasValue ||
            dto.ExecutedDuration <= TimeSpan.Zero)
        {
            throw new ArgumentException(
                "A duração executada deve ser maior que zero."
            );
        }

        var distanceMode = ValidateDistanceMode(dto.DistanceCountingMode);
        ValidateStepAdvanceMode(dto.StepAdvanceMode);

        double distance;

        if (dto.GpsCoordinates != null)
        {
            distance = CalculateDistanceKm(
                dto.GpsCoordinates,
                distanceMode
            );
        }
        else
        {
            if (!dto.ExecutedDistanceKm.HasValue ||
                !double.IsFinite(dto.ExecutedDistanceKm.Value) ||
                dto.ExecutedDistanceKm <= 0)
            {
                throw new ArgumentException(
                    "A distância executada deve ser maior que zero."
                );
            }

            distance = dto.ExecutedDistanceKm.Value;
        }

        if (dto.IsCooperTest &&
            dto.ExecutedDuration.Value != TimeSpan.FromMinutes(12))
        {
            throw new ArgumentException(
                "O teste de Cooper exige duração de exatamente 12 minutos."
            );
        }

        return distance;
    }

    private static double CalculateCooperVo2(double distanceKm)
    {
        var vo2Max = (distanceKm * 1000 - 504.9) / 44.73;

        if (!double.IsFinite(vo2Max) || vo2Max <= 0)
            throw new ArgumentException(
                "A distância informada não permite calcular um VO2 máximo válido."
            );

        return Math.Round(vo2Max, 2);
    }

    private static void UpdateCurrentVo2Max(RunnerProfile profile)
    {
        if (profile.Vo2History.Any(r => r.Source == Vo2MaxSource.Laboratory) ||
            profile.Vo2History.Any(r =>
                r.Source != Vo2MaxSource.CooperTest &&
                r.Source != Vo2MaxSource.Laboratory))
        {
            return;
        }

        var latest = profile.Vo2History
            .Where(r => r.Source == Vo2MaxSource.CooperTest)
            .OrderByDescending(r => r.RecordedAtUtc)
            .FirstOrDefault();

        if (latest == null && profile.Vo2Max > 0)
            return;

        if (latest != null)
            profile.Vo2Max = latest.Vo2Max;
    }

    private async Task RegisterCooperResultAsync(
        RunnerProfile profile,
        WorkoutSession session
    )
    {
        var record = new Vo2MaxRecord(
            profile.Id,
            CalculateCooperVo2(session.ActualDistanceKm),
            Vo2MaxSource.CooperTest,
            "Teste de Cooper de 12 minutos",
            session.Id
        );

        profile.Vo2History.Add(record);
        UpdateCurrentVo2Max(profile);

        await runnerProfileRepository.SaveChangesAsync();
    }

    private async Task UpdateCooperResultAsync(
        RunnerProfile profile,
        WorkoutSession session
    )
    {
        var vo2Max = CalculateCooperVo2(session.ActualDistanceKm);

        var record = profile.Vo2History
            .FirstOrDefault(r => r.WorkoutSessionId == session.Id);

        if (record == null)
        {
            profile.Vo2History.Add(new Vo2MaxRecord(
                profile.Id,
                vo2Max,
                Vo2MaxSource.CooperTest,
                "Teste de Cooper de 12 minutos",
                session.Id
            ));
        }
        else
        {
            record.UpdateResult(vo2Max);
        }

        UpdateCurrentVo2Max(profile);
        await runnerProfileRepository.SaveChangesAsync();
    }

    private static WorkoutSession CreateSession(
        Guid workoutId,
        UpdateWorkoutExecutionDto dto,
        double distance
    )
    {
        var duration = dto.ExecutedDuration!.Value;

        return new WorkoutSession
        {
            Id = Guid.NewGuid(),
            WorkoutId = workoutId,
            ActualDistanceKm = distance,
            ActualDuration = duration,
            AveragePaceMinKm = duration.TotalMinutes / distance,
            AvgHeartRate = dto.AvgHeartRate,
            ExecutionNotes = dto.ExecutionNotes,
            IsCooperTest = dto.IsCooperTest,
            DistanceCountingMode = ValidateDistanceMode(dto.DistanceCountingMode),
            StepAdvanceMode = ValidateStepAdvanceMode(dto.StepAdvanceMode),
            FinishedAt = DateTime.UtcNow
        };
    }

    public async Task<IEnumerable<WorkoutDto>> GetWorkoutsByUserIdAsync(
        Guid userId
    )
    {
        var workouts = await repository.GetByUserIdAsync(userId);
        return workouts.Select(ToDto);
    }

    public async Task<WorkoutDto?> GetWorkoutByIdAsync(
        Guid id,
        Guid userId
    )
    {
        var workout = await repository.GetByIdAsync(id);

        return workout == null || workout.UserId != userId
            ? null
            : ToDto(workout);
    }

    public async Task<WorkoutDto> CreateWorkoutAsync(CreateWorkoutDto dto)
    {
        var workout = new Workout
        {
            Id = Guid.NewGuid(),
            UserId = dto.UserId,
            Name = dto.Name,
            Date = dto.Date,
            PlannedDistanceKm = dto.PlannedDistanceKm,
            PlannedDuration = dto.PlannedDuration,
            Status = "Planned",
            IsDeleted = false,
            PrescriptionText = dto.PrescriptionText,
            PrescriptionStructureJson = dto.PrescriptionStructureJson
        };

        await repository.AddAsync(workout);
        return ToDto(workout);
    }

    public async Task<bool> UpdateWorkoutAsync(
        Guid id,
        Guid userId,
        UpdateWorkoutDto dto
    )
    {
        var workout = await repository.GetByIdAsync(id);

        if (workout == null || workout.UserId != userId)
            return false;

        workout.Name = dto.Name;
        workout.Date = dto.Date;
        workout.PlannedDistanceKm = dto.PlannedDistanceKm;
        workout.PlannedDuration = dto.PlannedDuration;
        workout.PrescriptionText = dto.PrescriptionText;
        workout.PrescriptionStructureJson = dto.PrescriptionStructureJson;

        await repository.UpdateAsync(workout);
        return true;
    }

    public async Task<WorkoutSessionDto?> CreateWorkoutExecutionAsync(
        Guid workoutId,
        Guid userId,
        UpdateWorkoutExecutionDto dto
    )
    {
        var workout = await repository.GetByIdAsync(workoutId);

        if (workout == null || workout.UserId != userId)
            return null;

        var distance = ValidateExecution(dto);

        if (dto.IsCooperTest)
            CalculateCooperVo2(distance);

        var session = CreateSession(workoutId, dto, distance);

        if (dto.GpsCoordinates != null)
        {
            session.Route = new Route
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                WorkoutSessionId = session.Id,
                Name = workout.Name,
                GpsCoordinatesJson = JsonSerializer.Serialize(
                    dto.GpsCoordinates
                )
            };
        }

        await repository.AddSessionAsync(session);

        if (session.IsCooperTest)
        {
            var profile = await runnerProfileRepository.GetByUserIdAsync(userId);

            if (profile != null)
                await RegisterCooperResultAsync(profile, session);
        }

        return ToSessionDto(session);
    }

    public async Task<bool> UpdateWorkoutExecutionAsync(
        Guid workoutId,
        Guid sessionId,
        Guid userId,
        UpdateWorkoutExecutionDto dto
    )
    {
        var workout = await repository.GetByIdAsync(workoutId);

        if (workout == null || workout.UserId != userId)
            return false;

        var session = await repository.GetSessionByIdAsync(sessionId);

        if (session == null || session.WorkoutId != workoutId)
            return false;

        if (dto.GpsCoordinates != null)
            throw new ArgumentException(
                "O percurso GPS não pode ser substituído durante a edição manual da sessão."
            );

        var distance = ValidateExecution(dto);

        if (dto.IsCooperTest)
            CalculateCooperVo2(distance);

        var profile = await runnerProfileRepository.GetByUserIdAsync(userId);

        var existingRecord = profile?.Vo2History
            .FirstOrDefault(r => r.WorkoutSessionId == session.Id);

        if (existingRecord != null && !dto.IsCooperTest)
            throw new ArgumentException(
                "Esta sessão já possui uma avaliação Cooper vinculada. Mantenha a identificação do teste para preservar a integridade do histórico."
            );

        var duration = dto.ExecutedDuration!.Value;

        session.ActualDistanceKm = distance;
        session.ActualDuration = duration;
        session.AveragePaceMinKm = duration.TotalMinutes / distance;
        session.AvgHeartRate = dto.AvgHeartRate;
        session.ExecutionNotes = dto.ExecutionNotes;
        session.IsCooperTest = dto.IsCooperTest;

        if (dto.DistanceCountingMode != null)
            session.DistanceCountingMode =
                ValidateDistanceMode(dto.DistanceCountingMode);

        if (dto.StepAdvanceMode != null)
            session.StepAdvanceMode =
                ValidateStepAdvanceMode(dto.StepAdvanceMode);

        await repository.UpdateSessionAsync(session);

        if (session.IsCooperTest && profile != null)
            await UpdateCooperResultAsync(profile, session);

        return true;
    }

    public async Task<RouteDto?> GetWorkoutRouteAsync(
        Guid workoutId,
        Guid sessionId,
        Guid userId
    )
    {
        var workout = await repository.GetByIdAsync(workoutId);

        if (workout == null || workout.UserId != userId)
            return null;

        var session = await repository.GetSessionByIdAsync(sessionId);

        if (session == null || session.WorkoutId != workoutId)
            return null;

        var route = await repository.GetRouteBySessionIdAsync(sessionId);

        if (route == null || route.UserId != userId)
            return null;

        var coordinates =
            JsonSerializer.Deserialize<List<GpsCoordinateDto>>(
                route.GpsCoordinatesJson
            );

        if (coordinates == null)
            return null;

        return new RouteDto(
            route.Id,
            sessionId,
            route.Name,
            coordinates
        );
    }

    public async Task<bool> DeleteWorkoutAsync(Guid id, Guid userId)
    {
        var workout = await repository.GetByIdAsync(id);

        if (workout == null || workout.UserId != userId)
            return false;

        workout.IsDeleted = true;

        await repository.UpdateAsync(workout);
        return true;
    }
}