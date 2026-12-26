using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using VOHUP.Domain.Entities;
using VOHUP.Infrastructure.Persistence;
using Xunit;

namespace VOHUP.Infrastructure.Tests.Persistence;

public class ActivityRepositoryTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly DbContextOptions<VOHUPDbContext> _options;
    private readonly VOHUPDbContext _context;
    private readonly ActivityRepository _repository;

    public ActivityRepositoryTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        _options = new DbContextOptionsBuilder<VOHUPDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new VOHUPDbContext(_options);
        _context.Database.EnsureCreated();

        _repository = new ActivityRepository(_context);
    }

    private async Task<Guid> CreateUserAsync()
    {
        var user = new User(
            "Usuário de Teste",
            $"teste-{Guid.NewGuid()}@vohup.test",
            "hash-de-teste"
        );

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return user.Id;
    }

    private static Activity CreateActivity(
        Guid userId,
        string? fileHash = null,
        string? sourceActivityId = null)
    {
        return new Activity
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Source = "File",
            SourceActivityId = sourceActivityId,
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

    [Fact]
    public async Task AddAsync_Should_Persist_Activity()
    {
        var userId = await CreateUserAsync();
        var activity = CreateActivity(userId);

        await _repository.AddAsync(activity);

        var stored = await _context.Activities
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == activity.Id);

        Assert.NotNull(stored);
        Assert.Equal(userId, stored.UserId);
        Assert.Equal("Running", stored.SportType);
        Assert.Equal(5000, stored.DistanceMeters);
    }

    [Fact]
    public async Task GetByIdAsync_Should_Return_Activity_Owned_By_User()
    {
        var userId = await CreateUserAsync();
        var activity = CreateActivity(userId);

        _context.Activities.Add(activity);
        await _context.SaveChangesAsync();

        var result = await _repository.GetByIdAsync(
            activity.Id,
            userId
        );

        Assert.NotNull(result);
        Assert.Equal(activity.Id, result.Id);
        Assert.Equal(userId, result.UserId);
    }

    [Fact]
    public async Task GetByIdAsync_Should_Not_Return_Another_Users_Activity()
    {
        var ownerId = await CreateUserAsync();
        var anotherUserId = await CreateUserAsync();

        var activity = CreateActivity(ownerId);

        _context.Activities.Add(activity);
        await _context.SaveChangesAsync();

        var result = await _repository.GetByIdAsync(
            activity.Id,
            anotherUserId
        );

        Assert.Null(result);
    }

    [Fact]
    public async Task GetByUserIdAsync_Should_Return_Only_Users_Activities()
    {
        var firstUserId = await CreateUserAsync();
        var secondUserId = await CreateUserAsync();

        var firstActivity = CreateActivity(firstUserId);
        var secondActivity = CreateActivity(secondUserId);

        _context.Activities.AddRange(
            firstActivity,
            secondActivity
        );

        await _context.SaveChangesAsync();

        var result = await _repository.GetByUserIdAsync(firstUserId);

        var activities = result.ToList();

        Assert.Single(activities);
        Assert.Equal(firstUserId, activities[0].UserId);
        Assert.Equal(firstActivity.Id, activities[0].Id);
    }

    [Fact]
    public async Task GetByFileHashAsync_Should_Return_Activity_For_User()
    {
        var userId = await CreateUserAsync();
        var fileHash = Guid.NewGuid().ToString("N");

        var activity = CreateActivity(userId, fileHash);

        _context.Activities.Add(activity);
        await _context.SaveChangesAsync();

        var result = await _repository.GetByFileHashAsync(
            userId,
            fileHash
        );

        Assert.NotNull(result);
        Assert.Equal(activity.Id, result.Id);
        Assert.Equal(fileHash, result.FileSha256);
    }

    [Fact]
    public async Task GetBySourceActivityIdAsync_Should_Return_Activity_For_User()
    {
        var userId = await CreateUserAsync();
        var sourceActivityId = Guid.NewGuid().ToString("N");

        var activity = CreateActivity(
            userId,
            sourceActivityId: sourceActivityId
        );

        activity.Source = "Garmin";

        _context.Activities.Add(activity);
        await _context.SaveChangesAsync();

        var result = await _repository.GetBySourceActivityIdAsync(
            userId,
            "Garmin",
            sourceActivityId
        );

        Assert.NotNull(result);
        Assert.Equal(activity.Id, result.Id);
        Assert.Equal("Garmin", result.Source);
    }

    [Fact]
    public async Task GetRouteByActivityIdAsync_Should_Return_Only_Owners_Route()
    {
        var userId = await CreateUserAsync();
        var anotherUserId = await CreateUserAsync();

        var activity = CreateActivity(userId);

        var route = new Route
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            ActivityId = activity.Id,
            Name = "Rota importada",
            GpsCoordinatesJson = "[]"
        };

        activity.Route = route;

        _context.Activities.Add(activity);
        await _context.SaveChangesAsync();

        var result = await _repository.GetRouteByActivityIdAsync(
            activity.Id,
            anotherUserId
        );

        Assert.Null(result);

        result = await _repository.GetRouteByActivityIdAsync(
            activity.Id,
            userId
        );

        Assert.NotNull(result);
        Assert.Equal(activity.Id, result.ActivityId);
        Assert.Equal(userId, result.UserId);
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }
}