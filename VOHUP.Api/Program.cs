using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using FluentValidation;
using FluentValidation.AspNetCore;
using VOHUP.Application.Interfaces;
using VOHUP.Application.Services;
using VOHUP.Application.Validators;
using VOHUP.Domain.Interfaces;
using VOHUP.Infrastructure.Persistence;
using VOHUP.Api.Middlewares;

var builder = WebApplication.CreateBuilder(args);

var configuredDatabasePath = builder.Configuration["Database:Path"];

var databasePath = string.IsNullOrWhiteSpace(configuredDatabasePath)
    ? Path.Combine(builder.Environment.ContentRootPath, "VOHUP.db")
    : Path.GetFullPath(configuredDatabasePath);

var databaseDirectory = Path.GetDirectoryName(databasePath);

if (!string.IsNullOrWhiteSpace(databaseDirectory))
{
    Directory.CreateDirectory(databaseDirectory);
}

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Data Source=VOHUP.db";

var sqliteConnectionString = new Microsoft.Data.Sqlite.SqliteConnectionStringBuilder(connectionString)
{
    DataSource = databasePath
}.ToString();

builder.Services.AddDbContext<VOHUPDbContext>(options =>
    options.UseSqlite(sqliteConnectionString));

builder.Services.AddScoped<IWorkoutRepository, WorkoutRepository>();
builder.Services.AddScoped<IActivityRepository, ActivityRepository>();
builder.Services.AddScoped<IWorkoutService, WorkoutService>();
builder.Services.AddScoped<IRunnerProfileRepository, RunnerProfileRepository>();
builder.Services.AddScoped<IRunnerProfileService, RunnerProfileService>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IAuthService, AuthService>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("DevelopmentFrontend", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173")
            .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
            .WithHeaders("Content-Type", "Authorization");
    });
});

var secretKey = builder.Configuration["JwtSettings:Secret"]
    ?? throw new InvalidOperationException("JWT Secret não configurado.");

var jwtIssuer = builder.Configuration["JwtSettings:Issuer"] ?? "VOHUP";
var jwtAudience = builder.Configuration["JwtSettings:Audience"] ?? "VOHUP";

var secretBytes = Encoding.UTF8.GetBytes(secretKey);

if (secretBytes.Length < 32)
{
    throw new InvalidOperationException(
        "A chave JWT deve possuir no mínimo 32 bytes.");
}

var key = new SymmetricSecurityKey(secretBytes);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.SaveToken = false;

    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = key,
        ValidateIssuer = true,
        ValidIssuer = jwtIssuer,
        ValidateAudience = true,
        ValidAudience = jwtAudience,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromSeconds(30)
    };
});

builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddValidatorsFromAssemblyContaining<CreateWorkoutDtoValidator>();

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<VOHUPDbContext>();
    dbContext.Database.Migrate();
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseCors("DevelopmentFrontend");

    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseHttpsRedirection();
}

app.MapGet("/", context =>
{
    context.Response.Redirect("/swagger");
    return Task.CompletedTask;
});

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

public partial class Program { }