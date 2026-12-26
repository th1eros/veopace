using VOHUP.Domain.Entities;

namespace VOHUP.Application.Interfaces;

public interface IRunnerProfileRepository
{
    Task<RunnerProfile?> GetByUserIdAsync(Guid userId);
    Task<string?> GetUserNameByIdAsync(Guid userId);
    Task AddAsync(RunnerProfile profile);
    Task SaveChangesAsync();
}