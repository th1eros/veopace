using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VOHUP.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddVo2HistoryAndCooperTest : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_RunnerProfiles_UserId",
                table: "RunnerProfiles");

            migrationBuilder.AddColumn<bool>(
                name: "IsCooperTest",
                table: "WorkoutSessions",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "AnaerobicThresholdHr",
                table: "RunnerProfiles",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "BirthDate",
                table: "RunnerProfiles",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "Vo2Max",
                table: "RunnerProfiles",
                type: "REAL",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<string>(
                name: "ZoneMethod",
                table: "RunnerProfiles",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateTable(
                name: "Vo2MaxRecords",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    RunnerProfileId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Vo2Max = table.Column<double>(type: "REAL", nullable: false),
                    RecordedAtUtc = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Vo2MaxRecords", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Vo2MaxRecords_RunnerProfiles_RunnerProfileId",
                        column: x => x.RunnerProfileId,
                        principalTable: "RunnerProfiles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_RunnerProfiles_UserId",
                table: "RunnerProfiles",
                column: "UserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Vo2MaxRecords_RunnerProfileId",
                table: "Vo2MaxRecords",
                column: "RunnerProfileId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Vo2MaxRecords");

            migrationBuilder.DropIndex(
                name: "IX_RunnerProfiles_UserId",
                table: "RunnerProfiles");

            migrationBuilder.DropColumn(
                name: "IsCooperTest",
                table: "WorkoutSessions");

            migrationBuilder.DropColumn(
                name: "AnaerobicThresholdHr",
                table: "RunnerProfiles");

            migrationBuilder.DropColumn(
                name: "BirthDate",
                table: "RunnerProfiles");

            migrationBuilder.DropColumn(
                name: "Vo2Max",
                table: "RunnerProfiles");

            migrationBuilder.DropColumn(
                name: "ZoneMethod",
                table: "RunnerProfiles");

            migrationBuilder.CreateIndex(
                name: "IX_RunnerProfiles_UserId",
                table: "RunnerProfiles",
                column: "UserId");
        }
    }
}
