
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using PersistenceDbContext = VOHUP.Infrastructure.Persistence.VOHUPDbContext;

namespace VOHUP.Infrastructure.Data;

public class VOHUPDbContextFactory : IDesignTimeDbContextFactory<PersistenceDbContext>
{
    public PersistenceDbContext CreateDbContext(string[] args)
    {
        var currentDirectory = Directory.GetCurrentDirectory();

        var solutionDirectory = Path.GetFileName(currentDirectory.TrimEnd(
            Path.DirectorySeparatorChar,
            Path.AltDirectorySeparatorChar
        )).Equals("VOHUP.Api", StringComparison.OrdinalIgnoreCase)
            ? Directory.GetParent(currentDirectory)!.FullName
            : currentDirectory;

        var databasePath = Path.GetFullPath(
            Path.Combine(solutionDirectory, "VOHUP.Api", "VOHUP.db")
        );

        var optionsBuilder = new DbContextOptionsBuilder<PersistenceDbContext>();

        optionsBuilder.UseSqlite($"Data Source={databasePath}");

        return new PersistenceDbContext(optionsBuilder.Options);
    }
}
