using System.Text.Json;
using Moq;
using VOHUP.Application.DTOs;
using VOHUP.Application.Interfaces;
using VOHUP.Application.Services;
using VOHUP.Domain.Entities;
using Xunit;

namespace VOHUP.Application.Tests.Services;

public class WorkoutServiceTests
{
    private readonly Mock<IWorkoutRepository> _repoMock = new();
    private readonly Mock<IRunnerProfileRepository> _runnerProfileRepoMock = new();
    private readonly WorkoutService _service;

    public WorkoutServiceTests()
    {
        _service = new WorkoutService(_repoMock.Object, _runnerProfileRepoMock.Object);
    }

    [Fact]
    public async Task CreateWorkoutAsync_Should_Call_Repository()
    {
        var dto = new CreateWorkoutDto(Guid.NewGuid(), "Corrida", DateTime.UtcNow, 5.0, TimeSpan.FromMinutes(30));
        var result = await _service.CreateWorkoutAsync(dto);
        Assert.Equal(dto.Name, result.Name);
        _repoMock.Verify(r => r.AddAsync(It.IsAny<Workout>()), Times.Once());
    }

    [Fact]
    public async Task GetWorkoutByIdAsync_Should_Return_Workout_When_Owner()
    {
        var id = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = id, UserId = userId, Name = "Intervalado", Status = "Planned" };
        _repoMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(workout);
        var result = await _service.GetWorkoutByIdAsync(id, userId);
        Assert.NotNull(result);
        Assert.Equal("Intervalado", result.Name);
    }

    [Fact]
    public async Task GetWorkoutByIdAsync_Should_Return_Null_When_Not_Found()
    {
        _repoMock.Setup(r => r.GetByIdAsync(It.IsAny<Guid>())).ReturnsAsync((Workout?)null);
        var result = await _service.GetWorkoutByIdAsync(Guid.NewGuid(), Guid.NewGuid());
        Assert.Null(result);
    }

    [Fact]
    public async Task GetWorkoutByIdAsync_Should_Return_Null_When_Not_Owner()
    {
        var id = Guid.NewGuid();
        var workout = new Workout { Id = id, UserId = Guid.NewGuid(), Name = "Alheio", Status = "Planned" };
        _repoMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(workout);
        var result = await _service.GetWorkoutByIdAsync(id, Guid.NewGuid());
        Assert.Null(result);
    }

    [Fact]
    public async Task GetWorkoutsByUserIdAsync_Should_Return_Workouts()
    {
        var userId = Guid.NewGuid();
        var workouts = new List<Workout> { new() { Id = Guid.NewGuid(), UserId = userId, Name = "Treino A" } };
        _repoMock.Setup(r => r.GetByUserIdAsync(userId)).ReturnsAsync(workouts);
        var result = await _service.GetWorkoutsByUserIdAsync(userId);
        Assert.Single(result);
    }

    [Fact]
    public async Task UpdateWorkoutAsync_Should_Modify_Workout_When_Owner()
    {
        var id = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = id, UserId = userId, Name = "Antigo", Status = "Planned" };
        _repoMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(workout);
        var dto = new UpdateWorkoutDto("Atualizado", DateTime.UtcNow, 10.0, TimeSpan.FromMinutes(50));
        var result = await _service.UpdateWorkoutAsync(id, userId, dto);
        Assert.True(result);
        Assert.Equal("Atualizado", workout.Name);
        _repoMock.Verify(r => r.UpdateAsync(workout), Times.Once());
    }

    [Fact]
    public async Task UpdateWorkoutAsync_Should_Return_False_When_Not_Owner()
    {
        var id = Guid.NewGuid();
        var workout = new Workout { Id = id, UserId = Guid.NewGuid(), Name = "Antigo", Status = "Planned" };
        _repoMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(workout);
        var dto = new UpdateWorkoutDto("Atualizado", DateTime.UtcNow, 10.0, TimeSpan.FromMinutes(50));
        var result = await _service.UpdateWorkoutAsync(id, Guid.NewGuid(), dto);
        Assert.False(result);
        Assert.Equal("Antigo", workout.Name);
        _repoMock.Verify(r => r.UpdateAsync(It.IsAny<Workout>()), Times.Never());
    }

    [Fact]
    public async Task DeleteWorkoutAsync_Should_Soft_Delete_When_Owner()
    {
        var id = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = id, UserId = userId, Name = "Ativo", Status = "Planned", IsDeleted = false };
        _repoMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(workout);
        var result = await _service.DeleteWorkoutAsync(id, userId);
        Assert.True(result);
        Assert.True(workout.IsDeleted);
        _repoMock.Verify(r => r.UpdateAsync(workout), Times.Once());
    }

    [Fact]
    public async Task DeleteWorkoutAsync_Should_Return_False_When_Not_Found()
    {
        _repoMock.Setup(r => r.GetByIdAsync(It.IsAny<Guid>())).ReturnsAsync((Workout?)null);
        var result = await _service.DeleteWorkoutAsync(Guid.NewGuid(), Guid.NewGuid());
        Assert.False(result);
        _repoMock.Verify(r => r.UpdateAsync(It.IsAny<Workout>()), Times.Never());
    }

    [Fact]
    public async Task DeleteWorkoutAsync_Should_Return_False_When_Not_Owner()
    {
        var id = Guid.NewGuid();
        var workout = new Workout { Id = id, UserId = Guid.NewGuid(), IsDeleted = false };
        _repoMock.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(workout);
        var result = await _service.DeleteWorkoutAsync(id, Guid.NewGuid());
        Assert.False(result);
        Assert.False(workout.IsDeleted);
        _repoMock.Verify(r => r.UpdateAsync(It.IsAny<Workout>()), Times.Never());
    }

    [Fact]
    public async Task CreateWorkoutExecutionAsync_Should_Calculate_Distance_And_Save_Gps_Route()
    {
        var workoutId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = workoutId, UserId = userId, Name = "Corrida GPS", Status = "Planned" };
        var start = DateTime.UtcNow;
        var coordinates = new List<GpsCoordinateDto>
        {
            new(0, 0, 5, start),
            new(0, 0.01, 5, start.AddMinutes(3))
        };
        WorkoutSession? savedSession = null;
        _repoMock.Setup(r => r.GetByIdAsync(workoutId)).ReturnsAsync(workout);
        _repoMock.Setup(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()))
            .Callback<WorkoutSession>(session => savedSession = session)
            .Returns(Task.CompletedTask);
        var dto = new UpdateWorkoutExecutionDto(null, TimeSpan.FromMinutes(10), null, null, null, false, coordinates);
        var result = await _service.CreateWorkoutExecutionAsync(workoutId, userId, dto);
        Assert.NotNull(result);
        Assert.NotNull(savedSession);
        Assert.Equal(1.112, savedSession.ActualDistanceKm, 3);
        Assert.Equal(workoutId, savedSession.WorkoutId);
        Assert.NotNull(savedSession.Route);
        Assert.Equal(userId, savedSession.Route.UserId);
        Assert.Equal(savedSession.Id, savedSession.Route.WorkoutSessionId);
        Assert.Equal(workout.Name, savedSession.Route.Name);
        var savedCoordinates = JsonSerializer.Deserialize<List<GpsCoordinateDto>>(savedSession.Route.GpsCoordinatesJson);
        Assert.NotNull(savedCoordinates);
        Assert.Equal(2, savedCoordinates.Count);
        Assert.Equal(1.112, result.ActualDistanceKm, 3);
        _repoMock.Verify(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()), Times.Once());
    }

    [Fact]
    public async Task CreateWorkoutExecutionAsync_Should_Reject_Gps_When_Speed_Exceeds_40_Kmh()
    {
        var workoutId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = workoutId, UserId = userId, Name = "Corrida GPS", Status = "Planned" };
        var start = DateTime.UtcNow;
        var coordinates = new List<GpsCoordinateDto>
        {
            new(0, 0, 5, start),
            new(0, 0.01, 5, start.AddMinutes(1))
        };
        _repoMock.Setup(r => r.GetByIdAsync(workoutId)).ReturnsAsync(workout);
        var dto = new UpdateWorkoutExecutionDto(null, TimeSpan.FromMinutes(10), null, null, null, false, coordinates);
        await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateWorkoutExecutionAsync(workoutId, userId, dto));
        _repoMock.Verify(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()), Times.Never());
    }

    [Fact]
    public async Task CreateWorkoutExecutionAsync_Should_Accept_Gps_When_Speed_Is_Below_40_Kmh()
    {
        var workoutId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = workoutId, UserId = userId, Name = "Corrida GPS", Status = "Planned" };
        var start = DateTime.UtcNow;
        var coordinates = new List<GpsCoordinateDto>
        {
            new(0, 0, 5, start),
            new(0, 0.01, 5, start.AddMinutes(2))
        };
        WorkoutSession? savedSession = null;
        _repoMock.Setup(r => r.GetByIdAsync(workoutId)).ReturnsAsync(workout);
        _repoMock.Setup(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()))
            .Callback<WorkoutSession>(session => savedSession = session)
            .Returns(Task.CompletedTask);
        var dto = new UpdateWorkoutExecutionDto(null, TimeSpan.FromMinutes(10), null, null, null, false, coordinates);
        var result = await _service.CreateWorkoutExecutionAsync(workoutId, userId, dto);
        Assert.NotNull(result);
        Assert.NotNull(savedSession);
        Assert.Equal(1.112, savedSession.ActualDistanceKm, 3);
        _repoMock.Verify(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()), Times.Once());
    }

    [Fact]
    public async Task CreateWorkoutExecutionAsync_Should_Reject_Invalid_Gps_Coordinates()
    {
        var workoutId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = workoutId, UserId = userId, Name = "Corrida GPS", Status = "Planned" };
        _repoMock.Setup(r => r.GetByIdAsync(workoutId)).ReturnsAsync(workout);
        var start = DateTime.UtcNow;
        var coordinates = new List<GpsCoordinateDto>
        {
            new(0, 0, 5, start),
            new(91, 0, 5, start.AddMinutes(1))
        };
        var dto = new UpdateWorkoutExecutionDto(null, TimeSpan.FromMinutes(10), null, null, null, false, coordinates);
        await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateWorkoutExecutionAsync(workoutId, userId, dto));
        _repoMock.Verify(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()), Times.Never());
    }

    [Fact]
    public async Task CreateWorkoutExecutionAsync_Should_Reject_Gps_With_Less_Than_Two_Points()
    {
        var workoutId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = workoutId, UserId = userId, Name = "Corrida GPS", Status = "Planned" };
        _repoMock.Setup(r => r.GetByIdAsync(workoutId)).ReturnsAsync(workout);
        var coordinates = new List<GpsCoordinateDto> { new(0, 0, 5, DateTime.UtcNow) };
        var dto = new UpdateWorkoutExecutionDto(null, TimeSpan.FromMinutes(10), null, null, null, false, coordinates);
        await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateWorkoutExecutionAsync(workoutId, userId, dto));
        _repoMock.Verify(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()), Times.Never());
    }

    [Fact]
    public async Task CreateWorkoutExecutionAsync_Should_Preserve_Manual_Execution_Without_Route()
    {
        var workoutId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = workoutId, UserId = userId, Name = "Corrida manual", Status = "Planned" };
        WorkoutSession? savedSession = null;
        _repoMock.Setup(r => r.GetByIdAsync(workoutId)).ReturnsAsync(workout);
        _repoMock.Setup(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()))
            .Callback<WorkoutSession>(session => savedSession = session)
            .Returns(Task.CompletedTask);
        var dto = new UpdateWorkoutExecutionDto(5, TimeSpan.FromMinutes(30), null, null, null);
        var result = await _service.CreateWorkoutExecutionAsync(workoutId, userId, dto);
        Assert.NotNull(result);
        Assert.NotNull(savedSession);
        Assert.Equal(5, savedSession.ActualDistanceKm);
        Assert.Null(savedSession.Route);
        _repoMock.Verify(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()), Times.Once());
    }

    [Fact]
    public async Task CreateWorkoutExecutionAsync_Should_Reject_Gps_When_Timestamps_Are_Out_Of_Order()
    {
        var workoutId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = workoutId, UserId = userId, Name = "Corrida GPS", Status = "Planned" };
        var start = DateTime.UtcNow;
        _repoMock.Setup(r => r.GetByIdAsync(workoutId)).ReturnsAsync(workout);
        var coordinates = new List<GpsCoordinateDto>
        {
            new(0, 0, 5, start),
            new(0, 0.01, 5, start.AddMinutes(-1))
        };
        var dto = new UpdateWorkoutExecutionDto(null, TimeSpan.FromMinutes(10), null, null, null, false, coordinates);
        await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateWorkoutExecutionAsync(workoutId, userId, dto));
        _repoMock.Verify(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()), Times.Never());
    }

    [Fact]
    public async Task CreateWorkoutExecutionAsync_Should_Reject_Gps_When_Timestamp_Is_Not_Utc()
    {
        var workoutId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var workout = new Workout { Id = workoutId, UserId = userId, Name = "Corrida GPS", Status = "Planned" };
        _repoMock.Setup(r => r.GetByIdAsync(workoutId)).ReturnsAsync(workout);
        var localTimestamp = DateTime.SpecifyKind(DateTime.Now, DateTimeKind.Local);
        var coordinates = new List<GpsCoordinateDto>
        {
            new(0, 0, 5, localTimestamp),
            new(0, 0.01, 5, DateTime.UtcNow.AddMinutes(1))
        };
        var dto = new UpdateWorkoutExecutionDto(null, TimeSpan.FromMinutes(10), null, null, null, false, coordinates);
        await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateWorkoutExecutionAsync(workoutId, userId, dto));
        _repoMock.Verify(r => r.AddSessionAsync(It.IsAny<WorkoutSession>()), Times.Never());
    }
}