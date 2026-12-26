using Microsoft.EntityFrameworkCore;
using VOHUP.Application.Interfaces;
using VOHUP.Domain.Entities;

namespace VOHUP.Infrastructure.Persistence;

public class ActivityRepository(VOHUPDbContext context) : IActivityRepository
{
    public async Task<Activity?> GetByIdAsync(Guid id, Guid userId)
    {
        return await context.Activities
            .AsNoTracking()
            .Include(activity => activity.Route)
            .FirstOrDefaultAsync(activity =>
                activity.Id == id &&
                activity.UserId == userId
            );
    }

    public async Task<IEnumerable<Activity>> GetByUserIdAsync(Guid userId)
    {
        return await context.Activities
            .AsNoTracking()
            .Include(activity => activity.Route)
            .Where(activity => activity.UserId == userId)
            .OrderByDescending(activity => activity.StartedAtUtc)
            .ToListAsync();
    }

    public async Task<Activity?> GetByFileHashAsync(
        Guid userId,
        string fileSha256)
    {
        return await context.Activities
            .AsNoTracking()
            .FirstOrDefaultAsync(activity =>
                activity.UserId == userId &&
                activity.FileSha256 == fileSha256
            );
    }

    public async Task<Activity?> GetBySourceActivityIdAsync(
        Guid userId,
        string source,
        string sourceActivityId)
    {
        return await context.Activities
            .AsNoTracking()
            .FirstOrDefaultAsync(activity =>
                activity.UserId == userId &&
                activity.Source == source &&
                activity.SourceActivityId == sourceActivityId
            );
    }

    public async Task AddAsync(Activity activity)
    {
        await context.Activities.AddAsync(activity);
        await context.SaveChangesAsync();
    }

    public async Task<Route?> GetRouteByActivityIdAsync(
        Guid activityId,
        Guid userId)
    {
        return await context.Routes
            .AsNoTracking()
            .FirstOrDefaultAsync(route =>
                route.ActivityId == activityId &&
                route.UserId == userId
            );
    }
}