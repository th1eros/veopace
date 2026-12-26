using Dynastream.Fit;
using VOHUP.Application.DTOs;
using VOHUP.Application.Interfaces;

namespace VOHUP.Infrastructure.Importers;

public sealed class FitActivityParser : IActivityFileParser
{
    private const double FitCoordinateScale = 180.0 / 2147483648.0;

    public string Format => "FIT";

    public async Task<ParsedActivityData> ParseAsync(
        Stream fileStream,
        CancellationToken cancellationToken = default
    )
    {
        ArgumentNullException.ThrowIfNull(fileStream);

        if (!fileStream.CanRead)
        {
            throw new InvalidDataException(
                "O arquivo FIT não permite leitura."
            );
        }

        await using var memoryStream = new MemoryStream();

        await fileStream.CopyToAsync(
            memoryStream,
            cancellationToken
        );

        if (memoryStream.Length == 0)
        {
            throw new InvalidDataException(
                "O arquivo FIT está vazio."
            );
        }

        memoryStream.Position = 0;

        var decoder = new Decode();

        if (!decoder.IsFIT(memoryStream))
        {
            throw new InvalidDataException(
                "O arquivo enviado não possui um formato FIT válido."
            );
        }

        memoryStream.Position = 0;

        if (!decoder.CheckIntegrity(memoryStream))
        {
            throw new InvalidDataException(
                "O arquivo FIT apresentou falha na verificação de integridade."
            );
        }

        memoryStream.Position = 0;

        SessionMesg? session = null;
        DeviceInfoMesg? deviceInfo = null;

        var coordinates = new List<GpsCoordinateDto>();

        decoder.MesgEvent += (_, args) =>
        {
            var message = args.mesg;

            switch (message.Name)
            {
                case "Session":
                    session ??= new SessionMesg(message);
                    break;

                case "DeviceInfo":
                    deviceInfo ??= new DeviceInfoMesg(message);
                    break;

                case "Record":
                    var record = new RecordMesg(message);
                    var coordinate = ParseCoordinate(record);

                    if (coordinate is not null)
                    {
                        coordinates.Add(coordinate);
                    }

                    break;
            }
        };

        cancellationToken.ThrowIfCancellationRequested();

        bool readSuccessfully;

        try
        {
            readSuccessfully = decoder.Read(memoryStream);
        }
        catch (Exception exception)
        {
            throw new InvalidDataException(
                "Não foi possível interpretar as mensagens do arquivo FIT.",
                exception
            );
        }

        cancellationToken.ThrowIfCancellationRequested();

        if (!readSuccessfully || session is null)
        {
            throw new InvalidDataException(
                "O arquivo FIT não contém uma sessão de atividade válida."
            );
        }

        var startTime = ConvertFitDateTime(session.GetStartTime());

        if (startTime is null)
        {
            throw new InvalidDataException(
                "A sessão FIT não possui uma data de início válida."
            );
        }

        var elapsedTime = session.GetTotalTimerTime()
            ?? session.GetTotalElapsedTime();

        TimeSpan? duration = elapsedTime.HasValue
            && float.IsFinite(elapsedTime.Value)
            && elapsedTime.Value >= 0
                ? TimeSpan.FromSeconds(elapsedTime.Value)
                : null;

        var distance = session.GetTotalDistance();

        var averageCadence = session.GetAvgRunningCadence()
            ?? session.GetAvgCadence();

        var manufacturer = deviceInfo?.GetManufacturer();

        var manufacturerName = manufacturer.HasValue
            ? manufacturer.Value.ToString()
            : null;

        var deviceModel = deviceInfo?.GetProductNameAsString();

        if (string.IsNullOrWhiteSpace(deviceModel))
        {
            deviceModel = null;
        }

        return new ParsedActivityData(
            SportType: MapSport(session.GetSport()?.ToString()),
            StartedAtUtc: startTime.Value,
            Duration: duration,
            DistanceMeters: IsValidNumber(distance)
                ? distance.GetValueOrDefault()
                : null,
            AverageHeartRate: session.GetAvgHeartRate(),
            MaximumHeartRate: session.GetMaxHeartRate(),
            AverageCadence: IsValidNumber(averageCadence)
                ? averageCadence.GetValueOrDefault()
                : null,
            TotalElevationGainMeters: session.GetTotalAscent(),
            Calories: session.GetTotalCalories(),
            DeviceManufacturer: manufacturerName,
            DeviceModel: deviceModel,
            Coordinates: coordinates.AsReadOnly()
        );
    }

    private static GpsCoordinateDto? ParseCoordinate(
        RecordMesg record
    )
    {
        var latitude = record.GetPositionLat();
        var longitude = record.GetPositionLong();

        if (!latitude.HasValue || !longitude.HasValue)
        {
            return null;
        }

        var latitudeDegrees = latitude.Value * FitCoordinateScale;
        var longitudeDegrees = longitude.Value * FitCoordinateScale;

        if (!double.IsFinite(latitudeDegrees)
            || !double.IsFinite(longitudeDegrees)
            || latitudeDegrees is < -90 or > 90
            || longitudeDegrees is < -180 or > 180)
        {
            return null;
        }

        var recordedAt = ConvertFitDateTime(
            record.GetTimestamp()
        );

        if (!recordedAt.HasValue)
        {
            return null;
        }

        var accuracy = record.GetGpsAccuracy();

        return new GpsCoordinateDto(
            Latitude: latitudeDegrees,
            Longitude: longitudeDegrees,
            AccuracyMeters: accuracy.HasValue
                ? accuracy.Value
                : null,
            RecordedAtUtc: recordedAt.Value
        );
    }

    private static System.DateTime? ConvertFitDateTime(
        Dynastream.Fit.DateTime fitDateTime
    )
    {
        try
        {
            var dateTime = fitDateTime.GetDateTime();

            if (dateTime.Year < 1990)
            {
                return null;
            }

            return System.DateTime.SpecifyKind(
                dateTime,
                DateTimeKind.Utc
            );
        }
        catch
        {
            return null;
        }
    }

    private static bool IsValidNumber(float? value)
    {
        return value.HasValue
            && float.IsFinite(value.Value)
            && value.Value >= 0;
    }

    private static string MapSport(string? sport)
    {
        return sport?.ToLowerInvariant() switch
        {
            "running" => "Running",
            "walking" => "Walking",
            "cycling" => "Cycling",
            "hiking" => "Hiking",
            "fitness_equipment" => "Fitness",
            "training" => "Training",
            "strength_training" => "StrengthTraining",
            _ => "Other"
        };
    }
}