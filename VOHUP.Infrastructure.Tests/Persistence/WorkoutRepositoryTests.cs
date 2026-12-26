using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using VOHUP.Domain.Entities;
using VOHUP.Infrastructure.Persistence;
using Xunit;

namespace VOHUP.Infrastructure.Tests.Persistence;

public class WorkoutRepositoryTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly DbContextOptions<VOHUPDbContext> _options;
    private readonly VOHUPDbContext _context;
    private readonly WorkoutRepository _repository;

    public WorkoutRepositoryTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        _options = new DbContextOptionsBuilder<VOHUPDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new VOHUPDbContext(_options);
        _context.Database.EnsureCreated();

        _repository = new WorkoutRepository(_context);
    }

    private async Task<Guid> CreateUserAsync()
    {
        var user = new User(
            "Usuário de Teste",
            $"teste-{Guid.NewGuid()}@VOHUP.test",
            "hash-de-teste"
        );

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return user.Id;
    }

    [Fact]
    public async Task AddAsync_Should_Persist_Workout()
    {
        var userId = await CreateUserAsync();

        var workout = new Workout
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Name = "Corrida",
            Status = "Planned"
        };

        await _repository.AddAsync(workout);

        var stored = await _context.Workouts.FindAsync(workout.Id);

        Assert.NotNull(stored);
        Assert.Equal("Corrida", stored.Name);
        Assert.Equal(userId, stored.UserId);
    }

    [Fact]
    public async Task GetByIdAsync_Should_Return_Workout()
    {
        var userId = await CreateUserAsync();

        var workout = new Workout
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Name = "Intervalado",
            Status = "Planned"
        };

        _context.Workouts.Add(workout);
        await _context.SaveChangesAsync();

        var result = await _repository.GetByIdAsync(workout.Id);

        Assert.NotNull(result);
        Assert.Equal("Intervalado", result.Name);
    }

    [Fact]
    public async Task GetByUserIdAsync_Should_Return_Workouts()
    {
        var userId = await CreateUserAsync();

        var workout = new Workout
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Name = "Treino A",
            Status = "Planned"
        };

        _context.Workouts.Add(workout);
        await _context.SaveChangesAsync();

        var result = await _repository.GetByUserIdAsync(userId);

        Assert.Single(result);
        Assert.Equal("Treino A", result.First().Name);
    }

    [Fact]
    public async Task UpdateAsync_Should_Modify_Workout()
    {
        var userId = await CreateUserAsync();

        var workout = new Workout
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Name = "Antigo",
            Status = "Planned"
        };

        _context.Workouts.Add(workout);
        await _context.SaveChangesAsync();

        workout.Name = "Atualizado";
        await _repository.UpdateAsync(workout);

        var result = await _context.Workouts.FindAsync(workout.Id);

        Assert.NotNull(result);
        Assert.Equal("Atualizado", result.Name);
    }

    [Fact]
    public async Task AddSessionAsync_Should_Persist_Session_And_Gps_Route()
    {
        var userId = await CreateUserAsync();

        var workout = new Workout
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Name = "Corrida GPS",
            Status = "Planned"
        };

        _context.Workouts.Add(workout);
        await _context.SaveChangesAsync();

        var session = new WorkoutSession
        {
            Id = Guid.NewGuid(),
            WorkoutId = workout.Id,
            ActualDistanceKm = 1.112,
            ActualDuration = TimeSpan.FromMinutes(10),
            AveragePaceMinKm = 10 / 1.112,
            FinishedAt = DateTime.UtcNow,
            Route = new Route
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Name = workout.Name,
                WorkoutSessionId = null,
                GpsCoordinatesJson = "[{\"Latitude\":0,\"Longitude\":0},{\"Latitude\":0,\"Longitude\":0.01}]"
            }
        };

        session.Route.WorkoutSessionId = session.Id;

        await _repository.AddSessionAsync(session);

        _context.ChangeTracker.Clear();

        var storedSession = await _repository.GetSessionByIdAsync(session.Id);
        var storedRoute = await _repository.GetRouteBySessionIdAsync(session.Id);

        Assert.NotNull(storedSession);
        Assert.Equal(workout.Id, storedSession.WorkoutId);
        Assert.Equal(1.112, storedSession.ActualDistanceKm, 3);

        Assert.NotNull(storedRoute);
        Assert.Equal(session.Id, storedRoute.WorkoutSessionId);
        Assert.Equal(userId, storedRoute.UserId);
        Assert.Equal(workout.Name, storedRoute.Name);
        Assert.Contains("Latitude", storedRoute.GpsCoordinatesJson);
        Assert.Contains("Longitude", storedRoute.GpsCoordinatesJson);
    }

    [Fact]
    public async Task GetRouteBySessionIdAsync_Should_Return_Null_When_Route_Does_Not_Exist()
    {
        var result = await _repository.GetRouteBySessionIdAsync(Guid.NewGuid());

        Assert.Null(result);
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }
}