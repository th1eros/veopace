using FluentValidation.TestHelper;
using Xunit;
using VOHUP.Application.DTOs;
using VOHUP.Application.Validators;

namespace VOHUP.Application.Tests;

public class CreateWorkoutValidatorTests
{
    private readonly CreateWorkoutDtoValidator _validator = new();

    [Fact]
    public async Task Should_Not_Have_Error_When_Dto_Is_Valid()
    {
        var dto = new CreateWorkoutDto(Guid.NewGuid(), "Corrida Leve", DateTime.UtcNow.AddDays(1), 5, TimeSpan.FromMinutes(30));
        var result = await _validator.TestValidateAsync(dto);
        result.ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public async Task Should_Not_Have_Error_When_UserId_Is_Empty()
    {
        var dto = new CreateWorkoutDto(Guid.Empty, "Corrida", DateTime.UtcNow, 5, TimeSpan.FromMinutes(30));
        var result = await _validator.TestValidateAsync(dto);
        result.ShouldNotHaveValidationErrorFor(x => x.UserId);
    }

    [Fact]
    public async Task Should_Have_Error_When_Name_Is_Empty()
    {
        var dto = new CreateWorkoutDto(Guid.NewGuid(), "", DateTime.UtcNow, 5, TimeSpan.FromMinutes(30));
        var result = await _validator.TestValidateAsync(dto);
        result.ShouldHaveValidationErrorFor(x => x.Name);
    }

    [Fact]
    public async Task Should_Have_Error_When_Name_Exceeds_Maximum_Length()
    {
        var dto = new CreateWorkoutDto(Guid.NewGuid(), new string('A', 101), DateTime.UtcNow, 5, TimeSpan.FromMinutes(30));
        var result = await _validator.TestValidateAsync(dto);
        result.ShouldHaveValidationErrorFor(x => x.Name);
    }

    [Fact]
    public async Task Should_Not_Have_Error_When_Date_Is_In_The_Past()
    {
        var dto = new CreateWorkoutDto(Guid.NewGuid(), "Corrida", DateTime.UtcNow.AddDays(-1), 5, TimeSpan.FromMinutes(30));
        var result = await _validator.TestValidateAsync(dto);
        result.ShouldNotHaveValidationErrorFor(x => x.Date);
    }

    [Fact]
    public async Task Should_Have_Error_When_Date_Is_Default()
    {
        var dto = new CreateWorkoutDto(Guid.NewGuid(), "Corrida", default, 5, TimeSpan.FromMinutes(30));
        var result = await _validator.TestValidateAsync(dto);
        result.ShouldHaveValidationErrorFor(x => x.Date);
    }

    [Fact]
    public async Task Should_Have_Error_When_Distance_Is_Zero_Or_Negative()
    {
        var dto = new CreateWorkoutDto(Guid.NewGuid(), "Corrida", DateTime.UtcNow, 0, TimeSpan.FromMinutes(30));
        var result = await _validator.TestValidateAsync(dto);
        result.ShouldHaveValidationErrorFor(x => x.PlannedDistanceKm);
    }

    [Fact]
    public async Task Should_Have_Error_When_Duration_Is_Zero_Or_Negative()
    {
        var dto = new CreateWorkoutDto(Guid.NewGuid(), "Corrida", DateTime.UtcNow, 5, TimeSpan.Zero);
        var result = await _validator.TestValidateAsync(dto);
        result.ShouldHaveValidationErrorFor(x => x.PlannedDuration);
    }
}