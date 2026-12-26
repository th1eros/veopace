using VOHUP.Application.DTOs;

namespace VOHUP.Application.Interfaces;

public interface IActivityService
{
    Task<IEnumerable<ActivityDto>> GetActivitiesByUserIdAsync(Guid userId);

    Task<ActivityDto?> GetActivityByIdAsync(Guid activityId, Guid userId);

    Task<ActivityRouteDto?> GetActivityRouteAsync(Guid activityId, Guid userId);

    Task<ImportActivityResultDto> ImportActivityAsync(
        Guid userId,
        Stream fileStream,
        string fileName
    );
}