using Microsoft.EntityFrameworkCore;
using VOHUP.Application.Interfaces;
using VOHUP.Domain.Entities;

namespace VOHUP.Infrastructure.Persistence;

public class WorkoutRepository(VOHUPDbContext context) : IWorkoutRepository
{
    public async Task<Workout?> GetByIdAsync(Guid id)
    {
        return await context.Workouts
            .Include(w => w.Sessions)
            .FirstOrDefaultAsync(w => w.Id == id && !w.IsDeleted);
    }

    public async Task<IEnumerable<Workout>> GetByUserIdAsync(Guid userId)
    {
        return await context.Workouts
            .Include(w => w.Sessions)
            .Where(w => w.UserId == userId && !w.IsDeleted)
            .ToListAsync();
    }

    public async Task<WorkoutSession?> GetSessionByIdAsync(Guid sessionId)
    {
        return await context.WorkoutSessions
            .FirstOrDefaultAsync(s => s.Id == sessionId);
    }

    public async Task<Route?> GetRouteBySessionIdAsync(Guid sessionId)
    {
        return await context.Routes
            .AsNoTracking()
            .FirstOrDefaultAsync(route => route.WorkoutSessionId == sessionId);
    }

    public async Task AddAsync(Workout workout)
    {
        await context.Workouts.AddAsync(workout);
        await context.SaveChangesAsync();
    }

    public async Task UpdateAsync(Workout workout)
    {
        context.Workouts.Update(workout);
        await context.SaveChangesAsync();
    }

    public async Task AddSessionAsync(WorkoutSession session)
    {
        await context.WorkoutSessions.AddAsync(session);
        await context.SaveChangesAsync();
    }

    public async Task UpdateSessionAsync(WorkoutSession session)
    {
        context.WorkoutSessions.Update(session);
        await context.SaveChangesAsync();
    }

    public async Task AddRouteAsync(Route route)
    {
        await context.Routes.AddAsync(route);
        await context.SaveChangesAsync();
    }
}