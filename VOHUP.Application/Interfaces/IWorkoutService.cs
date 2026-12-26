using VOHUP.Application.DTOs;

namespace VOHUP.Application.Interfaces;

public interface IWorkoutService
{
    Task<IEnumerable<WorkoutDto>> GetWorkoutsByUserIdAsync(Guid userId);
    Task<WorkoutDto?> GetWorkoutByIdAsync(Guid id, Guid userId);
    Task<WorkoutDto> CreateWorkoutAsync(CreateWorkoutDto dto);
    Task<bool> UpdateWorkoutAsync(Guid id, Guid userId, UpdateWorkoutDto dto);
    Task<WorkoutSessionDto?> CreateWorkoutExecutionAsync(Guid workoutId, Guid userId, UpdateWorkoutExecutionDto dto);
    Task<bool> UpdateWorkoutExecutionAsync(Guid workoutId, Guid sessionId, Guid userId, UpdateWorkoutExecutionDto dto);
    Task<RouteDto?> GetWorkoutRouteAsync(Guid workoutId, Guid sessionId, Guid userId);
    Task<bool> DeleteWorkoutAsync(Guid id, Guid userId);
}