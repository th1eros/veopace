using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace VOHUP.Api.Tests.Controllers;

public class WorkoutsControllerTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client = factory.CreateAuthenticatedClient(Guid.NewGuid());

    private static object ValidCommand(string name = "Treinamento de Corrida", int dayOffset = 1, double distance = 5.0) => new
    {
        Name = name,
        Date = DateTime.UtcNow.AddDays(dayOffset),
        PlannedDistanceKm = distance,
        PlannedDuration = TimeSpan.FromMinutes(30)
    };

    private static object ValidExecutionCommand() => new
    {
        ExecutedDistanceKm = 5.0,
        ExecutedDuration = TimeSpan.FromMinutes(30),
        ExecutedPace = "6:00",
        AvgHeartRate = 150,
        ExecutionNotes = "Execução de teste",
        IsCooperTest = false
    };

    private static object ValidGpsExecutionCommand()
    {
        var start = DateTime.UtcNow;

        return new
        {
            ExecutedDistanceKm = (double?)null,
            ExecutedDuration = TimeSpan.FromMinutes(3),
            ExecutedPace = (string?)null,
            AvgHeartRate = 150,
            ExecutionNotes = "Execução GPS de teste",
            IsCooperTest = false,
            GpsCoordinates = new[]
            {
                new
                {
                    Latitude = 0.0,
                    Longitude = 0.0,
                    AccuracyMeters = (double?)5.0,
                    RecordedAtUtc = start
                },
                new
                {
                    Latitude = 0.0,
                    Longitude = 0.01,
                    AccuracyMeters = (double?)5.0,
                    RecordedAtUtc = start.AddMinutes(3)
                }
            }
        };
    }

    [Fact]
    public async Task GetWorkouts_Should_Return_Unauthorized_Without_Token()
    {
        var response = await factory.CreateClient().GetAsync("/api/workouts");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetWorkouts_Should_Return_Success()
    {
        var response = await _client.GetAsync("/api/workouts");
        response.EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task GetWorkoutById_Should_Return_NotFound_When_Not_Exists()
    {
        var response = await _client.GetAsync($"/api/workouts/{Guid.NewGuid()}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task CreateWorkout_Should_Return_Created()
    {
        var response = await _client.PostAsJsonAsync("/api/workouts", ValidCommand());
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task CreateWorkout_Should_Return_BadRequest_When_Data_Is_Invalid()
    {
        var response = await _client.PostAsJsonAsync("/api/workouts", (object)null!);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateWorkout_Should_Return_BadRequest_When_Name_Is_Empty()
    {
        var response = await _client.PostAsJsonAsync("/api/workouts", ValidCommand(name: ""));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateWorkout_Should_Return_Created_When_Date_Is_In_The_Past()
    {
        var response = await _client.PostAsJsonAsync("/api/workouts", ValidCommand(dayOffset: -1));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task CreateWorkout_Should_Return_BadRequest_When_Distance_Is_Zero_Or_Negative()
    {
        var response = await _client.PostAsJsonAsync("/api/workouts", ValidCommand(distance: 0.0));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateWorkout_Should_Return_NotFound_When_Not_Exists()
    {
        var response = await _client.PutAsJsonAsync($"/api/workouts/{Guid.NewGuid()}", ValidCommand("Atualizado", 1, 10.0));
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteWorkout_Should_Return_NotFound_When_Not_Exists()
    {
        var response = await _client.DeleteAsync($"/api/workouts/{Guid.NewGuid()}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Workout_Should_Not_Be_Accessible_By_Another_User()
    {
        var created = await _client.PostAsJsonAsync("/api/workouts", ValidCommand());
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        var other = factory.CreateAuthenticatedClient(Guid.NewGuid());

        var get = await other.GetAsync($"/api/workouts/{id}");
        var put = await other.PutAsJsonAsync($"/api/workouts/{id}", ValidCommand("Invasor"));
        var delete = await other.DeleteAsync($"/api/workouts/{id}");

        Assert.Equal(HttpStatusCode.NotFound, get.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, put.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, delete.StatusCode);
    }

    [Fact]
    public async Task CreateWorkoutExecution_Should_Return_NotFound_For_Another_User_Workout()
    {
        var created = await _client.PostAsJsonAsync("/api/workouts", ValidCommand());
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        var workoutId = (await created.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var other = factory.CreateAuthenticatedClient(Guid.NewGuid());

        var response = await other.PostAsJsonAsync(
            $"/api/workouts/{workoutId}/sessions",
            ValidExecutionCommand()
        );

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UpdateWorkoutExecution_Should_Return_NotFound_For_Another_User_Session()
    {
        var createdWorkout = await _client.PostAsJsonAsync(
            "/api/workouts",
            ValidCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createdWorkout.StatusCode);

        var workoutId = (await createdWorkout.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var createdSession = await _client.PostAsJsonAsync(
            $"/api/workouts/{workoutId}/sessions",
            ValidExecutionCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createdSession.StatusCode);

        var sessionId = (await createdSession.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var other = factory.CreateAuthenticatedClient(Guid.NewGuid());

        var response = await other.PutAsJsonAsync(
            $"/api/workouts/{workoutId}/sessions/{sessionId}",
            ValidExecutionCommand()
        );

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UpdateWorkoutExecution_Should_Return_NotFound_When_Session_Belongs_To_Another_Workout()
    {
        var firstWorkout = await _client.PostAsJsonAsync(
            "/api/workouts",
            ValidCommand("Treino 1")
        );

        var secondWorkout = await _client.PostAsJsonAsync(
            "/api/workouts",
            ValidCommand("Treino 2")
        );

        Assert.Equal(HttpStatusCode.Created, firstWorkout.StatusCode);
        Assert.Equal(HttpStatusCode.Created, secondWorkout.StatusCode);

        var firstWorkoutId = (await firstWorkout.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var secondWorkoutId = (await secondWorkout.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var createdSession = await _client.PostAsJsonAsync(
            $"/api/workouts/{firstWorkoutId}/sessions",
            ValidExecutionCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createdSession.StatusCode);

        var sessionId = (await createdSession.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var response = await _client.PutAsJsonAsync(
            $"/api/workouts/{secondWorkoutId}/sessions/{sessionId}",
            ValidExecutionCommand()
        );

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetWorkoutRoute_Should_Return_Success_With_GpsCoordinates()
    {
        var createdWorkout = await _client.PostAsJsonAsync(
            "/api/workouts",
            ValidCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createdWorkout.StatusCode);

        var workoutId = (await createdWorkout.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var createdSession = await _client.PostAsJsonAsync(
            $"/api/workouts/{workoutId}/sessions",
            ValidGpsExecutionCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createdSession.StatusCode);

        var sessionId = (await createdSession.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var response = await _client.GetAsync(
            $"/api/workouts/{workoutId}/sessions/{sessionId}/route"
        );

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var route = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(sessionId, route.GetProperty("workoutSessionId").GetGuid());
        Assert.Equal(2, route.GetProperty("coordinates").GetArrayLength());
    }

    [Fact]
    public async Task GetWorkoutRoute_Should_Return_NotFound_When_Session_Has_No_GpsRoute()
    {
        var createdWorkout = await _client.PostAsJsonAsync(
            "/api/workouts",
            ValidCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createdWorkout.StatusCode);

        var workoutId = (await createdWorkout.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var createdSession = await _client.PostAsJsonAsync(
            $"/api/workouts/{workoutId}/sessions",
            ValidExecutionCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createdSession.StatusCode);

        var sessionId = (await createdSession.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var response = await _client.GetAsync(
            $"/api/workouts/{workoutId}/sessions/{sessionId}/route"
        );

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetWorkoutRoute_Should_Return_Unauthorized_Without_Token()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync(
            $"/api/workouts/{Guid.NewGuid()}/sessions/{Guid.NewGuid()}/route"
        );

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetWorkoutRoute_Should_Return_NotFound_For_Another_User()
    {
        var createdWorkout = await _client.PostAsJsonAsync(
            "/api/workouts",
            ValidCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createdWorkout.StatusCode);

        var workoutId = (await createdWorkout.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var createdSession = await _client.PostAsJsonAsync(
            $"/api/workouts/{workoutId}/sessions",
            ValidGpsExecutionCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createdSession.StatusCode);

        var sessionId = (await createdSession.Content.ReadFromJsonAsync<JsonElement>())
            .GetProperty("id")
            .GetGuid();

        var other = factory.CreateAuthenticatedClient(Guid.NewGuid());

        var response = await other.GetAsync(
            $"/api/workouts/{workoutId}/sessions/{sessionId}/route"
        );

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}