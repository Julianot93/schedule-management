using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace edt_api.Migrations
{
    /// <inheritdoc />
    public partial class AccessCodeHashAndSecurity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "codeAcces",
                table: "CodesAccesEtudiants");

            migrationBuilder.AddColumn<string>(
                name: "codeHash",
                table: "CodesAccesEtudiants",
                type: "varchar(255)",
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "codePrecedentHash",
                table: "CodesAccesEtudiants",
                type: "varchar(255)",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "codeSalt",
                table: "CodesAccesEtudiants",
                type: "varchar(64)",
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "dateBlocage",
                table: "CodesAccesEtudiants",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "dateDesactivation",
                table: "CodesAccesEtudiants",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "dateRenouvellement",
                table: "CodesAccesEtudiants",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "tentativesEchec",
                table: "CodesAccesEtudiants",
                type: "int",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "codeHash",
                table: "CodesAccesEtudiants");

            migrationBuilder.DropColumn(
                name: "codePrecedentHash",
                table: "CodesAccesEtudiants");

            migrationBuilder.DropColumn(
                name: "codeSalt",
                table: "CodesAccesEtudiants");

            migrationBuilder.DropColumn(
                name: "dateBlocage",
                table: "CodesAccesEtudiants");

            migrationBuilder.DropColumn(
                name: "dateDesactivation",
                table: "CodesAccesEtudiants");

            migrationBuilder.DropColumn(
                name: "dateRenouvellement",
                table: "CodesAccesEtudiants");

            migrationBuilder.DropColumn(
                name: "tentativesEchec",
                table: "CodesAccesEtudiants");

            migrationBuilder.AddColumn<string>(
                name: "codeAcces",
                table: "CodesAccesEtudiants",
                type: "varchar(50)",
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");
        }
    }
}
