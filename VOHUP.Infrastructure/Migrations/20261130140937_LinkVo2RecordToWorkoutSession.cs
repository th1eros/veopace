using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VOHUP.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class LinkVo2RecordToWorkoutSession : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "WorkoutSessionId",
                table: "Vo2MaxRecords",
                type: "TEXT",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Vo2MaxRecords_WorkoutSessionId",
                table: "Vo2MaxRecords",
                column: "WorkoutSessionId",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Vo2MaxRecords_WorkoutSessions_WorkoutSessionId",
                table: "Vo2MaxRecords",
                column: "WorkoutSessionId",
                principalTable: "WorkoutSessions",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Vo2MaxRecords_WorkoutSessions_WorkoutSessionId",
                table: "Vo2MaxRecords");

            migrationBuilder.DropIndex(
                name: "IX_Vo2MaxRecords_WorkoutSessionId",
                table: "Vo2MaxRecords");

            migrationBuilder.DropColumn(
                name: "WorkoutSessionId",
                table: "Vo2MaxRecords");
        }
    }
}
