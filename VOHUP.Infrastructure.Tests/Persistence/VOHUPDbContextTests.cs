using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using VOHUP.Domain.Entities;
using VOHUP.Infrastructure.Persistence;
using Xunit;

namespace VOHUP.Infrastructure.Tests.Data;

public class VOHUPDbContextTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly DbContextOptions<VOHUPDbContext> _options;

    public VOHUPDbContextTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        _options = new DbContextOptionsBuilder<VOHUPDbContext>()
            .UseSqlite(_connection)
            .Options;

        using var context = new VOHUPDbContext(_options);
        context.Database.EnsureCreated();
    }

    [Fact]
    public async Task CanConnectAndSaveWorkout()
    {
        using var context = new VOHUPDbContext(_options);

        var user = CreateUser();

        context.Users.Add(user);
        await context.SaveChangesAsync();

        var workout = new Workout
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Name = "Teste",
            Status = "Planned"
        };

        context.Workouts.Add(workout);
        await context.SaveChangesAsync();

        var result = await context.Workouts.FindAsync(workout.Id);

        Assert.NotNull(result);
        Assert.Equal("Teste", result.Name);
        Assert.Equal(user.Id, result.UserId);
    }

    [Fact]
    public async Task CanSaveAndReadActivity()
    {
        using var context = new VOHUPDbContext(_options);

        var user = CreateUser();
        context.Users.Add(user);
        await context.SaveChangesAsync();

        var activity = CreateActivity(user.Id);

        context.Activities.Add(activity);
        await context.SaveChangesAsync();

        var result = await context.Activities
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == activity.Id);

        Assert.NotNull(result);
        Assert.Equal(user.Id, result.UserId);
        Assert.Equal("Running", result.SportType);
        Assert.Equal(5000, result.DistanceMeters);
    }

    [Fact]
    public async Task CanSaveActivityWithRoute()
    {
        using var context = new VOHUPDbContext(_options);

        var user = CreateUser();
        context.Users.Add(user);
        await context.SaveChangesAsync();

        var activity = CreateActivity(user.Id);

        var route = new Route
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            ActivityId = activity.Id,
            Name = "Rota importada",
            GpsCoordinatesJson = "[]"
        };

        activity.Route = route;

        context.Activities.Add(activity);
        await context.SaveChangesAsync();

        var result = await context.Activities
            .AsNoTracking()
            .Include(a => a.Route)
            .FirstOrDefaultAsync(a => a.Id == activity.Id);

        Assert.NotNull(result);
        Assert.NotNull(result.Route);
        Assert.Equal(activity.Id, result.Route.ActivityId);
        Assert.Equal(user.Id, result.Route.UserId);
    }

    [Fact]
    public async Task CannotImportSameFileTwiceForSameUser()
    {
        using var context = new VOHUPDbContext(_options);

        var user = CreateUser();
        context.Users.Add(user);
        await context.SaveChangesAsync();

        var fileHash = Guid.NewGuid().ToString("N");

        context.Activities.Add(CreateActivity(user.Id, fileHash));
        await context.SaveChangesAsync();

        context.ChangeTracker.Clear();

        context.Activities.Add(CreateActivity(user.Id, fileHash));

        await Assert.ThrowsAsync<DbUpdateException>(
            () => context.SaveChangesAsync()
        );
    }

    [Fact]
    public async Task DifferentUsersCanImportSameFileHash()
    {
        using var context = new VOHUPDbContext(_options);

        var firstUser = CreateUser();
        var secondUser = CreateUser();

        context.Users.AddRange(firstUser, secondUser);
        await context.SaveChangesAsync();

        var fileHash = Guid.NewGuid().ToString("N");

        context.Activities.AddRange(
            CreateActivity(firstUser.Id, fileHash),
            CreateActivity(secondUser.Id, fileHash)
        );

        await context.SaveChangesAsync();

        var count = await context.Activities
            .CountAsync(a => a.FileSha256 == fileHash);

        Assert.Equal(2, count);
    }

    private static User CreateUser()
    {
        return new User(
            "Usuário de Teste",
            $"teste-{Guid.NewGuid()}@vohup.test",
            "hash-de-teste"
        );
    }

    private static Activity CreateActivity(
        Guid userId,
        string? fileHash = null)
    {
        return new Activity
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Source = "File",
            FileFormat = "FIT",
            OriginalFileName = "atividade.fit",
            FileSha256 = fileHash,
            SportType = "Running",
            StartedAtUtc = DateTime.UtcNow,
            Duration = TimeSpan.FromMinutes(30),
            DistanceMeters = 5000,
            AverageHeartRate = 150,
            MaximumHeartRate = 175,
            AverageCadence = 85,
            TotalElevationGainMeters = 50,
            Calories = 350,
            DeviceManufacturer = "Amazfit",
            DeviceModel = "Teste"
        };
    }

    public void Dispose()
    {
        _connection.Dispose();
    }
}