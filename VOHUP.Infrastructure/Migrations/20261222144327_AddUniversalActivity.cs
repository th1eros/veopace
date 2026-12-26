using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VOHUP.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddUniversalActivity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "ActivityId",
                table: "Routes",
                type: "TEXT",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Activities",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                    Source = table.Column<string>(type: "TEXT", maxLength: 50, nullable: false),
                    SourceActivityId = table.Column<string>(type: "TEXT", maxLength: 200, nullable: true),
                    FileFormat = table.Column<string>(type: "TEXT", maxLength: 10, nullable: true),
                    OriginalFileName = table.Column<string>(type: "TEXT", maxLength: 255, nullable: true),
                    OriginalFileStorageKey = table.Column<string>(type: "TEXT", maxLength: 500, nullable: true),
                    FileSha256 = table.Column<string>(type: "TEXT", maxLength: 64, nullable: true),
                    SportType = table.Column<string>(type: "TEXT", maxLength: 50, nullable: false),
                    StartedAtUtc = table.Column<DateTime>(type: "TEXT", nullable: false),
                    Duration = table.Column<TimeSpan>(type: "TEXT", nullable: true),
                    DistanceMeters = table.Column<double>(type: "REAL", nullable: true),
                    AverageHeartRate = table.Column<int>(type: "INTEGER", nullable: true),
                    MaximumHeartRate = table.Column<int>(type: "INTEGER", nullable: true),
                    AverageCadence = table.Column<double>(type: "REAL", nullable: true),
                    TotalElevationGainMeters = table.Column<double>(type: "REAL", nullable: true),
                    Calories = table.Column<double>(type: "REAL", nullable: true),
                    DeviceManufacturer = table.Column<string>(type: "TEXT", nullable: true),
                    DeviceModel = table.Column<string>(type: "TEXT", nullable: true),
                    ImportedAtUtc = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Activities", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Activities_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Routes_ActivityId",
                table: "Routes",
                column: "ActivityId",
                unique: true,
                filter: "\"ActivityId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Activities_UserId_FileSha256",
                table: "Activities",
                columns: new[] { "UserId", "FileSha256" },
                unique: true,
                filter: "\"FileSha256\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Activities_UserId_Source_SourceActivityId",
                table: "Activities",
                columns: new[] { "UserId", "Source", "SourceActivityId" },
                unique: true,
                filter: "\"SourceActivityId\" IS NOT NULL");

            migrationBuilder.AddForeignKey(
                name: "FK_Routes_Activities_ActivityId",
                table: "Routes",
                column: "ActivityId",
                principalTable: "Activities",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Routes_Activities_ActivityId",
                table: "Routes");

            migrationBuilder.DropTable(
                name: "Activities");

            migrationBuilder.DropIndex(
                name: "IX_Routes_ActivityId",
                table: "Routes");

            migrationBuilder.DropColumn(
                name: "ActivityId",
                table: "Routes");
        }
    }
}
