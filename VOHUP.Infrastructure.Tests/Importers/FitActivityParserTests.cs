using VOHUP.Infrastructure.Importers;
using Xunit;
using Xunit.Abstractions;

namespace VOHUP.Infrastructure.Tests.Importers;

public sealed class FitActivityParserTests
{
    private readonly ITestOutputHelper _output;

    public FitActivityParserTests(ITestOutputHelper output)
    {
        _output = output;
    }

    [FitFact]
    public async Task ParseAsync_ShouldReadRealZeppFitFile()
    {
        var filePath = Environment.GetEnvironmentVariable(
            "VOHUP_FIT_TEST_FILE"
        );

        Assert.False(
            string.IsNullOrWhiteSpace(filePath),
            "A variável VOHUP_FIT_TEST_FILE não foi configurada."
        );

        Assert.True(
            File.Exists(filePath),
            $"Arquivo FIT não encontrado: {filePath}"
        );

        var parser = new FitActivityParser();

        await using var fileStream = File.OpenRead(filePath!);

        var result = await parser.ParseAsync(fileStream);

        _output.WriteLine($"Formato: FIT");
        _output.WriteLine($"Modalidade: {result.SportType}");
        _output.WriteLine($"Início UTC: {result.StartedAtUtc:O}");
        _output.WriteLine($"Duração: {result.Duration}");
        _output.WriteLine($"Distância: {result.DistanceMeters} metros");
        _output.WriteLine($"FC média: {result.AverageHeartRate}");
        _output.WriteLine($"FC máxima: {result.MaximumHeartRate}");
        _output.WriteLine($"Cadência média: {result.AverageCadence}");
        _output.WriteLine($"Elevação: {result.TotalElevationGainMeters}");
        _output.WriteLine($"Calorias: {result.Calories}");
        _output.WriteLine($"Fabricante: {result.DeviceManufacturer}");
        _output.WriteLine($"Dispositivo: {result.DeviceModel}");
        _output.WriteLine($"Coordenadas GPS: {result.Coordinates.Count}");

        Assert.NotEqual("Other", result.SportType);
        Assert.True(result.StartedAtUtc.Year >= 1990);
        Assert.True(
            result.DistanceMeters.HasValue
            && result.DistanceMeters.Value > 0,
            "A atividade não apresentou distância válida."
        );
        Assert.NotEmpty(result.Coordinates);

        Assert.All(result.Coordinates, coordinate =>
        {
            Assert.InRange(coordinate.Latitude, -90, 90);
            Assert.InRange(coordinate.Longitude, -180, 180);
            Assert.True(coordinate.RecordedAtUtc.Year >= 1990);
        });
    }
}