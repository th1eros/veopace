using Microsoft.EntityFrameworkCore;
using VOHUP.Domain.Entities;

namespace VOHUP.Infrastructure.Persistence;

public class VOHUPDbContext : DbContext
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Workout> Workouts => Set<Workout>();
    public DbSet<WorkoutSession> WorkoutSessions => Set<WorkoutSession>();
    public DbSet<RunnerProfile> RunnerProfiles => Set<RunnerProfile>();
    public DbSet<Vo2MaxRecord> Vo2MaxRecords => Set<Vo2MaxRecord>();
    public DbSet<TrainingGoal> TrainingGoals => Set<TrainingGoal>();
    public DbSet<PersonalRecord> PersonalRecords => Set<PersonalRecord>();
    public DbSet<Route> Routes => Set<Route>();
    public DbSet<Activity> Activities => Set<Activity>();

    public VOHUPDbContext(DbContextOptions<VOHUPDbContext> options)
        : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Workout>()
            .HasMany(workout => workout.Sessions)
            .WithOne(session => session.Workout)
            .HasForeignKey(session => session.WorkoutId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Workout>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(workout => workout.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<RunnerProfile>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(profile => profile.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<RunnerProfile>()
            .HasIndex(profile => profile.UserId)
            .IsUnique();

        modelBuilder.Entity<RunnerProfile>()
            .HasMany(profile => profile.Vo2History)
            .WithOne(record => record.RunnerProfile)
            .HasForeignKey(record => record.RunnerProfileId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Vo2MaxRecord>()
            .HasOne(record => record.WorkoutSession)
            .WithMany()
            .HasForeignKey(record => record.WorkoutSessionId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<Vo2MaxRecord>()
            .HasIndex(record => record.WorkoutSessionId)
            .IsUnique();

        modelBuilder.Entity<TrainingGoal>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(goal => goal.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<PersonalRecord>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(record => record.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Route>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(route => route.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<WorkoutSession>()
            .HasOne(session => session.Route)
            .WithOne()
            .HasForeignKey<Route>(route => route.WorkoutSessionId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Route>()
            .HasIndex(route => route.WorkoutSessionId)
            .IsUnique()
            .HasFilter("\"WorkoutSessionId\" IS NOT NULL");

        modelBuilder.Entity<Activity>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey(activity => activity.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Activity>()
            .Property(activity => activity.Source)
            .HasMaxLength(50)
            .IsRequired();

        modelBuilder.Entity<Activity>()
            .Property(activity => activity.SourceActivityId)
            .HasMaxLength(200);

        modelBuilder.Entity<Activity>()
            .Property(activity => activity.FileFormat)
            .HasMaxLength(10);

        modelBuilder.Entity<Activity>()
            .Property(activity => activity.OriginalFileName)
            .HasMaxLength(255);

        modelBuilder.Entity<Activity>()
            .Property(activity => activity.OriginalFileStorageKey)
            .HasMaxLength(500);

        modelBuilder.Entity<Activity>()
            .Property(activity => activity.FileSha256)
            .HasMaxLength(64);

        modelBuilder.Entity<Activity>()
            .Property(activity => activity.SportType)
            .HasMaxLength(50)
            .IsRequired();

        modelBuilder.Entity<Activity>()
            .HasIndex(activity => new
            {
                activity.UserId,
                activity.FileSha256
            })
            .IsUnique()
            .HasFilter("\"FileSha256\" IS NOT NULL");

        modelBuilder.Entity<Activity>()
            .HasIndex(activity => new
            {
                activity.UserId,
                activity.Source,
                activity.SourceActivityId
            })
            .IsUnique()
            .HasFilter("\"SourceActivityId\" IS NOT NULL");

        modelBuilder.Entity<Activity>()
            .HasOne(activity => activity.Route)
            .WithOne(route => route.Activity)
            .HasForeignKey<Route>(route => route.ActivityId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Route>()
            .HasIndex(route => route.ActivityId)
            .IsUnique()
            .HasFilter("\"ActivityId\" IS NOT NULL");
    }
}