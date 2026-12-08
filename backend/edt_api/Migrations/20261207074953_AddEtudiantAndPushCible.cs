using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace edt_api.Migrations
{
    /// <inheritdoc />
    public partial class AddEtudiantAndPushCible : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "codeAcces",
                table: "Utilisateurs",
                type: "varchar(20)",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<int>(
                name: "mentionId",
                table: "Utilisateurs",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "niveauId",
                table: "Utilisateurs",
                type: "int",
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "utilisateurId",
                table: "PushSubscriptions",
                type: "varchar(36)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "varchar(36)")
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "EtudiantidUt",
                table: "PushSubscriptions",
                type: "varchar(36)",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<int>(
                name: "mentionId",
                table: "PushSubscriptions",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "niveauId",
                table: "PushSubscriptions",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Utilisateurs_mentionId",
                table: "Utilisateurs",
                column: "mentionId");

            migrationBuilder.CreateIndex(
                name: "IX_Utilisateurs_niveauId",
                table: "Utilisateurs",
                column: "niveauId");

            migrationBuilder.CreateIndex(
                name: "IX_PushSubscriptions_EtudiantidUt",
                table: "PushSubscriptions",
                column: "EtudiantidUt");

            migrationBuilder.CreateIndex(
                name: "IX_PushSubscriptions_mentionId",
                table: "PushSubscriptions",
                column: "mentionId");

            migrationBuilder.CreateIndex(
                name: "IX_PushSubscriptions_niveauId",
                table: "PushSubscriptions",
                column: "niveauId");

            migrationBuilder.AddForeignKey(
                name: "FK_PushSubscriptions_Mentions_mentionId",
                table: "PushSubscriptions",
                column: "mentionId",
                principalTable: "Mentions",
                principalColumn: "idMent",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_PushSubscriptions_Niveaux_niveauId",
                table: "PushSubscriptions",
                column: "niveauId",
                principalTable: "Niveaux",
                principalColumn: "idNiv",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_PushSubscriptions_Utilisateurs_EtudiantidUt",
                table: "PushSubscriptions",
                column: "EtudiantidUt",
                principalTable: "Utilisateurs",
                principalColumn: "idUt");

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

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_PushSubscriptions_Mentions_mentionId",
                table: "PushSubscriptions");

            migrationBuilder.DropForeignKey(
                name: "FK_PushSubscriptions_Niveaux_niveauId",
                table: "PushSubscriptions");

            migrationBuilder.DropForeignKey(
                name: "FK_PushSubscriptions_Utilisateurs_EtudiantidUt",
                table: "PushSubscriptions");

            migrationBuilder.DropForeignKey(
                name: "FK_Utilisateurs_Mentions_mentionId",
                table: "Utilisateurs");

            migrationBuilder.DropForeignKey(
                name: "FK_Utilisateurs_Niveaux_niveauId",
                table: "Utilisateurs");

            migrationBuilder.DropIndex(
                name: "IX_Utilisateurs_mentionId",
                table: "Utilisateurs");

            migrationBuilder.DropIndex(
                name: "IX_Utilisateurs_niveauId",
                table: "Utilisateurs");

            migrationBuilder.DropIndex(
                name: "IX_PushSubscriptions_EtudiantidUt",
                table: "PushSubscriptions");

            migrationBuilder.DropIndex(
                name: "IX_PushSubscriptions_mentionId",
                table: "PushSubscriptions");

            migrationBuilder.DropIndex(
                name: "IX_PushSubscriptions_niveauId",
                table: "PushSubscriptions");

            migrationBuilder.DropColumn(
                name: "codeAcces",
                table: "Utilisateurs");

            migrationBuilder.DropColumn(
                name: "mentionId",
                table: "Utilisateurs");

            migrationBuilder.DropColumn(
                name: "niveauId",
                table: "Utilisateurs");

            migrationBuilder.DropColumn(
                name: "EtudiantidUt",
                table: "PushSubscriptions");

            migrationBuilder.DropColumn(
                name: "mentionId",
                table: "PushSubscriptions");

            migrationBuilder.DropColumn(
                name: "niveauId",
                table: "PushSubscriptions");

            migrationBuilder.UpdateData(
                table: "PushSubscriptions",
                keyColumn: "utilisateurId",
                keyValue: null,
                column: "utilisateurId",
                value: "");

            migrationBuilder.AlterColumn<string>(
                name: "utilisateurId",
                table: "PushSubscriptions",
                type: "varchar(36)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "varchar(36)",
                oldNullable: true)
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");
        }
    }
}
