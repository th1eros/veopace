using VOHUP.Application.DTOs;

namespace VOHUP.Application.Interfaces;

public interface IRunnerProfileService
{
    Task<RunnerVo2Dto?> GetVo2HistoryAsync(Guid userId);

    Task<RunnerProfileDto?> GetProfileAsync(Guid userId);

    Task<bool> CreateProfileAsync(
        Guid userId,
        CreateRunnerProfileDto dto
    );

    Task<bool> UpdateProfileAsync(
        Guid userId,
        UpdateRunnerProfileDto dto
    );
}