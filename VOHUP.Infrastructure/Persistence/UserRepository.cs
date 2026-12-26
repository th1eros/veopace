using Microsoft.EntityFrameworkCore;
using VOHUP.Domain.Entities;
using VOHUP.Domain.Interfaces;

namespace VOHUP.Infrastructure.Persistence;

public class UserRepository : IUserRepository
{
    private readonly VOHUPDbContext _context;

    public UserRepository(VOHUPDbContext context) => _context = context;

    public async Task<User?> GetByEmailAsync(string email) =>
        await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email == email);

    public async Task AddAsync(User user)
    {
        await _context.Users.AddAsync(user);
        await _context.SaveChangesAsync();
    }
}