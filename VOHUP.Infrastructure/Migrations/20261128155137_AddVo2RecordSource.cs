using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VOHUP.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddVo2RecordSource : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Method",
                table: "Vo2MaxRecords",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "Source",
                table: "Vo2MaxRecords",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Method",
                table: "Vo2MaxRecords");

            migrationBuilder.DropColumn(
                name: "Source",
                table: "Vo2MaxRecords");
        }
    }
}
