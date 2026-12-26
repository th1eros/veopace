using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VOHUP.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkoutSessionExecutionModes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DistanceCountingMode",
                table: "WorkoutSessions",
                type: "TEXT",
                nullable: false,
                defaultValue: "all");

            migrationBuilder.AddColumn<string>(
                name: "StepAdvanceMode",
                table: "WorkoutSessions",
                type: "TEXT",
                nullable: false,
                defaultValue: "any");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DistanceCountingMode",
                table: "WorkoutSessions");

            migrationBuilder.DropColumn(
                name: "StepAdvanceMode",
                table: "WorkoutSessions");
        }
    }
}

