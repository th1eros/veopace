using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VOHUP.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddGpsRouteToWorkoutSession : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "WorkoutSessionId",
                table: "Routes",
                type: "TEXT",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Routes_WorkoutSessionId",
                table: "Routes",
                column: "WorkoutSessionId",
                unique: true,
                filter: "\"WorkoutSessionId\" IS NOT NULL");

            migrationBuilder.AddForeignKey(
                name: "FK_Routes_WorkoutSessions_WorkoutSessionId",
                table: "Routes",
                column: "WorkoutSessionId",
                principalTable: "WorkoutSessions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Routes_WorkoutSessions_WorkoutSessionId",
                table: "Routes");

            migrationBuilder.DropIndex(
                name: "IX_Routes_WorkoutSessionId",
                table: "Routes");

            migrationBuilder.DropColumn(
                name: "WorkoutSessionId",
                table: "Routes");
        }
    }
}
