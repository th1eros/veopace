using VOHUP.Domain.Entities;

namespace VOHUP.Application.Interfaces;

public interface IActivityRepository
{
    Task<Activity?> GetByIdAsync(Guid id, Guid userId);

    Task<IEnumerable<Activity>> GetByUserIdAsync(Guid userId);

    Task<Activity?> GetByFileHashAsync(Guid userId, string fileSha256);

    Task<Activity?> GetBySourceActivityIdAsync(
        Guid userId,
        string source,
        string sourceActivityId
    );

    Task AddAsync(Activity activity);

    Task<Route?> GetRouteByActivityIdAsync(Guid activityId, Guid userId);
}