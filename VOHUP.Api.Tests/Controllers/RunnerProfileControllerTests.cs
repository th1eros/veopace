using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using VOHUP.Domain.Entities;
using VOHUP.Infrastructure.Persistence;
using Xunit;

namespace VOHUP.Api.Tests.Controllers;

public class RunnerProfileControllerTests(
    CustomWebApplicationFactory factory
) : IClassFixture<CustomWebApplicationFactory>
{
    private readonly Guid _userId = Guid.NewGuid();

    private HttpClient CreateClient()
    {
        return factory.CreateAuthenticatedClient(_userId);
    }

    private static object ValidProfileCommand()
    {
        return new
        {
            BirthDate = (DateTime?)null,
            WeightKg = 70.0,
            HeightCm = 175.0,
            MaxHeartRate = 190,
            AnaerobicThresholdHr = (int?)null,
            ZoneMethod = "maxHr"
        };
    }

    private static object ValidUpdateCommand()
    {
        return new
        {
            BirthDate = new DateTime(1995, 6, 15),
            WeightKg = 72.0,
            HeightCm = 176.0,
            MaxHeartRate = 188,
            AnaerobicThresholdHr = 170,
            ZoneMethod = "threshold"
        };
    }

    [Fact]
    public async Task GetProfile_Should_Return_Unauthorized_Without_Token()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync("/api/runner-profile");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetProfile_Should_Return_NotFound_When_Profile_Does_Not_Exist()
    {
        var client = CreateClient();

        var response = await client.GetAsync("/api/runner-profile");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetProfile_Should_Return_Authenticated_User_Profile()
    {
        var client = CreateClient();

        var createResponse = await client.PostAsJsonAsync(
            "/api/runner-profile",
            ValidProfileCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var response = await client.GetAsync("/api/runner-profile");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(
            "Usuário de Teste",
            result.GetProperty("name").GetString()
        );

        Assert.Equal(
            70.0,
            result.GetProperty("weightKg").GetDouble()
        );

        Assert.Equal(
            175.0,
            result.GetProperty("heightCm").GetDouble()
        );

        Assert.Equal(
            190,
            result.GetProperty("maxHeartRate").GetInt32()
        );

        Assert.Equal(
            "maxHr",
            result.GetProperty("zoneMethod").GetString()
        );
    }

    [Fact]
    public async Task GetVo2History_Should_Return_Unauthorized_Without_Token()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync("/api/runner-profile/vo2");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetVo2History_Should_Return_NotFound_When_Profile_Does_Not_Exist()
    {
        var client = CreateClient();

        var response = await client.GetAsync("/api/runner-profile/vo2");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task CreateProfile_Should_Return_Created()
    {
        var client = CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/runner-profile",
            ValidProfileCommand()
        );

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task CreateProfile_Should_Return_Conflict_When_Profile_Already_Exists()
    {
        var client = CreateClient();

        var firstResponse = await client.PostAsJsonAsync(
            "/api/runner-profile",
            ValidProfileCommand()
        );

        var secondResponse = await client.PostAsJsonAsync(
            "/api/runner-profile",
            ValidProfileCommand()
        );

        Assert.Equal(HttpStatusCode.Created, firstResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, secondResponse.StatusCode);
    }

    [Fact]
    public async Task CreateProfile_Should_Return_BadRequest_When_Profile_Data_Is_Invalid()
    {
        var client = CreateClient();

        var invalidProfile = new
        {
            BirthDate = (DateTime?)null,
            WeightKg = -10.0,
            HeightCm = 175.0,
            MaxHeartRate = 190,
            AnaerobicThresholdHr = (int?)null,
            ZoneMethod = "maxHr"
        };

        var response = await client.PostAsJsonAsync(
            "/api/runner-profile",
            invalidProfile
        );

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateProfile_Should_Return_NoContent_When_Update_Is_Valid()
    {
        var client = CreateClient();

        var createResponse = await client.PostAsJsonAsync(
            "/api/runner-profile",
            ValidProfileCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var response = await client.PutAsJsonAsync(
            "/api/runner-profile",
            ValidUpdateCommand()
        );

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var profileResponse = await client.GetAsync("/api/runner-profile");

        Assert.Equal(HttpStatusCode.OK, profileResponse.StatusCode);

        var result = await profileResponse.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(
            72.0,
            result.GetProperty("weightKg").GetDouble()
        );

        Assert.Equal(
            176.0,
            result.GetProperty("heightCm").GetDouble()
        );

        Assert.Equal(
            188,
            result.GetProperty("maxHeartRate").GetInt32()
        );

        Assert.Equal(
            170,
            result.GetProperty("anaerobicThresholdHr").GetInt32()
        );

        Assert.Equal(
            "threshold",
            result.GetProperty("zoneMethod").GetString()
        );
    }

    [Fact]
    public async Task UpdateProfile_Should_Return_NotFound_When_Profile_Does_Not_Exist()
    {
        var client = CreateClient();

        var response = await client.PutAsJsonAsync(
            "/api/runner-profile",
            ValidUpdateCommand()
        );

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UpdateProfile_Should_Return_BadRequest_When_Data_Is_Invalid()
    {
        var client = CreateClient();

        var createResponse = await client.PostAsJsonAsync(
            "/api/runner-profile",
            ValidProfileCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var invalidUpdate = new
        {
            BirthDate = (DateTime?)null,
            WeightKg = 72.0,
            HeightCm = 176.0,
            MaxHeartRate = 150,
            AnaerobicThresholdHr = 170,
            ZoneMethod = "threshold"
        };

        var response = await client.PutAsJsonAsync(
            "/api/runner-profile",
            invalidUpdate
        );

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateProfile_Should_Preserve_Current_Vo2Max()
    {
        var client = CreateClient();

        var createResponse = await client.PostAsJsonAsync(
            "/api/runner-profile",
            ValidProfileCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        using (var scope = factory.Services.CreateScope())
        {
            var context = scope.ServiceProvider
                .GetRequiredService<VOHUPDbContext>();

            var profile = await context.RunnerProfiles
                .FirstAsync(item => item.UserId == _userId);

            profile.Vo2Max = 48.5;

            await context.SaveChangesAsync();
        }

        var updateResponse = await client.PutAsJsonAsync(
            "/api/runner-profile",
            ValidUpdateCommand()
        );

        Assert.Equal(HttpStatusCode.NoContent, updateResponse.StatusCode);

        using (var scope = factory.Services.CreateScope())
        {
            var context = scope.ServiceProvider
                .GetRequiredService<VOHUPDbContext>();

            var profile = await context.RunnerProfiles
                .AsNoTracking()
                .FirstAsync(item => item.UserId == _userId);

            Assert.Equal(48.5, profile.Vo2Max);
        }
    }

    [Fact]
    public async Task GetProfile_Should_Return_Only_Authenticated_User_Profile()
    {
        var userAId = Guid.NewGuid();
        var userBId = Guid.NewGuid();

        var clientA = factory.CreateAuthenticatedClient(userAId);
        var clientB = factory.CreateAuthenticatedClient(userBId);

        var profileA = new
        {
            BirthDate = (DateTime?)null,
            WeightKg = 65.0,
            HeightCm = 165.0,
            MaxHeartRate = 185,
            AnaerobicThresholdHr = (int?)null,
            ZoneMethod = "maxHr"
        };

        var profileB = new
        {
            BirthDate = (DateTime?)null,
            WeightKg = 85.0,
            HeightCm = 185.0,
            MaxHeartRate = 195,
            AnaerobicThresholdHr = (int?)null,
            ZoneMethod = "maxHr"
        };

        var createA = await clientA.PostAsJsonAsync(
            "/api/runner-profile",
            profileA
        );

        var createB = await clientB.PostAsJsonAsync(
            "/api/runner-profile",
            profileB
        );

        Assert.Equal(HttpStatusCode.Created, createA.StatusCode);
        Assert.Equal(HttpStatusCode.Created, createB.StatusCode);

        var responseA = await clientA.GetAsync("/api/runner-profile");
        var responseB = await clientB.GetAsync("/api/runner-profile");

        Assert.Equal(HttpStatusCode.OK, responseA.StatusCode);
        Assert.Equal(HttpStatusCode.OK, responseB.StatusCode);

        var resultA = await responseA.Content.ReadFromJsonAsync<JsonElement>();
        var resultB = await responseB.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(65.0, resultA.GetProperty("weightKg").GetDouble());
        Assert.Equal(85.0, resultB.GetProperty("weightKg").GetDouble());

        Assert.Equal(
            userAId.ToString("N") + "@VOHUP.test",
            (await GetUserEmailAsync(userAId))
        );

        Assert.Equal(
            userBId.ToString("N") + "@VOHUP.test",
            (await GetUserEmailAsync(userBId))
        );
    }

    [Fact]
    public async Task GetVo2History_Should_Return_Only_Authenticated_User_History()
    {
        var userAId = Guid.NewGuid();
        var userBId = Guid.NewGuid();

        var clientA = factory.CreateAuthenticatedClient(userAId);
        var clientB = factory.CreateAuthenticatedClient(userBId);

        var createProfileA = await clientA.PostAsJsonAsync(
            "/api/runner-profile",
            ValidProfileCommand()
        );

        var createProfileB = await clientB.PostAsJsonAsync(
            "/api/runner-profile",
            ValidProfileCommand()
        );

        Assert.Equal(HttpStatusCode.Created, createProfileA.StatusCode);
        Assert.Equal(HttpStatusCode.Created, createProfileB.StatusCode);

        using (var scope = factory.Services.CreateScope())
        {
            var context = scope.ServiceProvider
                .GetRequiredService<VOHUPDbContext>();

            var profileA = await context.RunnerProfiles
                .AsNoTracking()
                .FirstAsync(profile => profile.UserId == userAId);

            var profileB = await context.RunnerProfiles
                .AsNoTracking()
                .FirstAsync(profile => profile.UserId == userBId);

            context.Vo2MaxRecords.AddRange(
                new Vo2MaxRecord(
                    profileA.Id,
                    42.5,
                    Vo2MaxSource.Laboratory,
                    "Avaliação laboratorial"
                ),
                new Vo2MaxRecord(
                    profileB.Id,
                    55.0,
                    Vo2MaxSource.Laboratory,
                    "Avaliação laboratorial"
                )
            );

            await context.SaveChangesAsync();
        }

        var responseA = await clientA.GetAsync(
            "/api/runner-profile/vo2"
        );

        var responseB = await clientB.GetAsync(
            "/api/runner-profile/vo2"
        );

        Assert.Equal(HttpStatusCode.OK, responseA.StatusCode);
        Assert.Equal(HttpStatusCode.OK, responseB.StatusCode);

        var resultA = await responseA.Content.ReadFromJsonAsync<JsonElement>();
        var resultB = await responseB.Content.ReadFromJsonAsync<JsonElement>();

        var historyA = resultA.GetProperty("history");
        var historyB = resultB.GetProperty("history");

        Assert.Single(historyA.EnumerateArray());
        Assert.Single(historyB.EnumerateArray());

        Assert.Equal(
            42.5,
            historyA[0].GetProperty("vo2Max").GetDouble()
        );

        Assert.Equal(
            55.0,
            historyB[0].GetProperty("vo2Max").GetDouble()
        );
    }

    private async Task<string?> GetUserEmailAsync(Guid userId)
    {
        using var scope = factory.Services.CreateScope();

        var context = scope.ServiceProvider
            .GetRequiredService<VOHUPDbContext>();

        return await context.Users
            .AsNoTracking()
            .Where(user => user.Id == userId)
            .Select(user => user.Email)
            .FirstOrDefaultAsync();
    }
}