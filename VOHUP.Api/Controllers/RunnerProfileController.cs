using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using VOHUP.Application.DTOs;
using VOHUP.Application.Interfaces;

namespace VOHUP.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/runner-profile")]
public class RunnerProfileController(
    IRunnerProfileService runnerProfileService
) : ControllerBase
{
    private Guid? GetCurrentUserId()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        return Guid.TryParse(claim, out var id) ? id : null;
    }

    [HttpGet]
    public async Task<IActionResult> GetProfile()
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized();

        var result = await runnerProfileService.GetProfileAsync(userId.Value);

        return result == null
            ? NotFound(new { message = "Perfil do atleta não encontrado." })
            : Ok(result);
    }

    [HttpGet("vo2")]
    public async Task<IActionResult> GetVo2History()
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized();

        var result = await runnerProfileService.GetVo2HistoryAsync(userId.Value);

        return result == null
            ? NotFound(new { message = "Perfil do atleta não encontrado." })
            : Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> CreateProfile(
        [FromBody] CreateRunnerProfileDto dto)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized();

        try
        {
            var created = await runnerProfileService.CreateProfileAsync(
                userId.Value,
                dto
            );

            if (!created)
            {
                return Conflict(new
                {
                    message = "O usuário já possui um perfil de atleta."
                });
            }

            return StatusCode(StatusCodes.Status201Created, new
            {
                message = "Perfil do atleta criado com sucesso."
            });
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut]
    public async Task<IActionResult> UpdateProfile(
        [FromBody] UpdateRunnerProfileDto dto)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized();

        try
        {
            var updated = await runnerProfileService.UpdateProfileAsync(
                userId.Value,
                dto
            );

            return updated
                ? NoContent()
                : NotFound(new { message = "Perfil do atleta não encontrado." });
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }
}