using VOHUP.Domain.Entities;

namespace VOHUP.Application.Interfaces;

public interface IWorkoutRepository
{
    Task<Workout?> GetByIdAsync(Guid id);
    Task<IEnumerable<Workout>> GetByUserIdAsync(Guid userId);
    Task<WorkoutSession?> GetSessionByIdAsync(Guid sessionId);
    Task<Route?> GetRouteBySessionIdAsync(Guid sessionId);
    Task AddAsync(Workout workout);
    Task UpdateAsync(Workout workout);
    Task AddSessionAsync(WorkoutSession session);
    Task UpdateSessionAsync(WorkoutSession session);
    Task AddRouteAsync(Route route);
}