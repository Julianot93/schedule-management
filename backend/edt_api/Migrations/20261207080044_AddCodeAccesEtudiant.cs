using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace edt_api.Migrations
{
    /// <inheritdoc />
    public partial class AddCodeAccesEtudiant : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Utilisateurs_Mentions_mentionId",
                table: "Utilisateurs");

            migrationBuilder.DropForeignKey(
                name: "FK_Utilisateurs_Niveaux_niveauId",
                table: "Utilisateurs");

            migrationBuilder.AddColumn<string>(
                name: "codeAcces",
                table: "PushSubscriptions",
                type: "varchar(50)",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "CodesAccesEtudiants",
                columns: table => new
                {
                    id = table.Column<string>(type: "varchar(36)", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    codeAcces = table.Column<string>(type: "varchar(50)", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    mentionId = table.Column<int>(type: "int", nullable: false),
                    niveauId = table.Column<int>(type: "int", nullable: false),
                    estActive = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    dateExpiration = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    dateCreation = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CodesAccesEtudiants", x => x.id);
                    table.ForeignKey(
                        name: "FK_CodesAccesEtudiants_Mentions_mentionId",
                        column: x => x.mentionId,
                        principalTable: "Mentions",
                        principalColumn: "idMent",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CodesAccesEtudiants_Niveaux_niveauId",
                        column: x => x.niveauId,
                        principalTable: "Niveaux",
                        principalColumn: "idNiv",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_CodesAccesEtudiants_mentionId",
                table: "CodesAccesEtudiants",
                column: "mentionId");

            migrationBuilder.CreateIndex(
                name: "IX_CodesAccesEtudiants_niveauId",
                table: "CodesAccesEtudiants",
                column: "niveauId");

            migrationBuilder.AddForeignKey(
                name: "FK_Utilisateurs_Mentions_mentionId",
                table: "Utilisateurs",
                column: "mentionId",
                principalTable: "Mentions",
                principalColumn: "idMent",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Utilisateurs_Niveaux_niveauId",
                table: "Utilisateurs",
                column: "niveauId",
                principalTable: "Niveaux",
                principalColumn: "idNiv",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Utilisateurs_Mentions_mentionId",
                table: "Utilisateurs");

            migrationBuilder.DropForeignKey(
                name: "FK_Utilisateurs_Niveaux_niveauId",
                table: "Utilisateurs");

            migrationBuilder.DropTable(
                name: "CodesAccesEtudiants");

            migrationBuilder.DropColumn(
                name: "codeAcces",
                table: "PushSubscriptions");

            migrationBuilder.AddForeignKey(
                name: "FK_Utilisateurs_Mentions_mentionId",
                table: "Utilisateurs",
                column: "mentionId",
                principalTable: "Mentions",
                principalColumn: "idMent");

            migrationBuilder.AddForeignKey(
                name: "FK_Utilisateurs_Niveaux_niveauId",
                table: "Utilisateurs",
                column: "niveauId",
                principalTable: "Niveaux",
                principalColumn: "idNiv");
        }
    }
}
