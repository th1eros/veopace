using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using VOHUP.Application.DTOs;
using VOHUP.Application.Interfaces;

namespace VOHUP.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/workouts")]
public class WorkoutsController(IWorkoutService workoutService) : ControllerBase
{
    private Guid? GetCurrentUserId()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(claim, out var id) ? id : null;
    }

    [HttpGet]
    public async Task<IActionResult> GetMyWorkouts()
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        var workouts = await workoutService.GetWorkoutsByUserIdAsync(userId.Value);
        return Ok(workouts);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        var workout = await workoutService.GetWorkoutByIdAsync(id, userId.Value);
        return workout == null ? NotFound() : Ok(workout);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateWorkoutDto dto)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        var dtoWithUser = dto with { UserId = userId.Value };
        var createdWorkout = await workoutService.CreateWorkoutAsync(dtoWithUser);

        return CreatedAtAction(
            nameof(GetById),
            new { id = createdWorkout.Id },
            createdWorkout
        );
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(
        Guid id,
        [FromBody] UpdateWorkoutDto dto)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        var success = await workoutService.UpdateWorkoutAsync(
            id,
            userId.Value,
            dto
        );

        return success ? NoContent() : NotFound();
    }

    [HttpPost("{id:guid}/sessions")]
    public async Task<IActionResult> CreateExecution(
        Guid id,
        [FromBody] UpdateWorkoutExecutionDto dto)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        try
        {
            var session = await workoutService.CreateWorkoutExecutionAsync(
                id,
                userId.Value,
                dto
            );

            return session == null
                ? NotFound()
                : CreatedAtAction(nameof(GetById), new { id }, session);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut("{id:guid}/sessions/{sessionId:guid}")]
    public async Task<IActionResult> UpdateExecution(
        Guid id,
        Guid sessionId,
        [FromBody] UpdateWorkoutExecutionDto dto)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        try
        {
            var success = await workoutService.UpdateWorkoutExecutionAsync(
                id,
                sessionId,
                userId.Value,
                dto
            );

            return success ? NoContent() : NotFound();
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet("{id:guid}/sessions/{sessionId:guid}/route")]
    public async Task<IActionResult> GetWorkoutRoute(
        Guid id,
        Guid sessionId)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        var route = await workoutService.GetWorkoutRouteAsync(
            id,
            sessionId,
            userId.Value
        );

        return route == null ? NotFound() : Ok(route);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        var success = await workoutService.DeleteWorkoutAsync(id, userId.Value);
        return success ? NoContent() : NotFound();
    }
}