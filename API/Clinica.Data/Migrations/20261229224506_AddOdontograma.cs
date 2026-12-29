using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Clinica.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddOdontograma : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Odontogramas",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PacienteId = table.Column<int>(type: "integer", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    FechaActualizacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    TipoDenticion = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false, defaultValue: "adulto"),
                    Observaciones = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false, defaultValue: ""),
                    UsuarioCreacion = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false, defaultValue: "")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Odontogramas", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Odontogramas_Pacientes_PacienteId",
                        column: x => x.PacienteId,
                        principalTable: "Pacientes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "OdontogramaDientes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    OdontogramaId = table.Column<int>(type: "integer", nullable: false),
                    NumeroPieza = table.Column<int>(type: "integer", nullable: false),
                    EstadoGeneral = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false, defaultValue: "sano"),
                    Observaciones = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false, defaultValue: ""),
                    FechaModificacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OdontogramaDientes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OdontogramaDientes_Odontogramas_OdontogramaId",
                        column: x => x.OdontogramaId,
                        principalTable: "Odontogramas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "OdontogramaSuperficies",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    OdontogramaDienteId = table.Column<int>(type: "integer", nullable: false),
                    Superficie = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Estado = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false, defaultValue: "sano"),
                    Observacion = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    FechaModificacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OdontogramaSuperficies", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OdontogramaSuperficies_OdontogramaDientes_OdontogramaDiente~",
                        column: x => x.OdontogramaDienteId,
                        principalTable: "OdontogramaDientes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_OdontogramaDientes_OdontogramaId_NumeroPieza",
                table: "OdontogramaDientes",
                columns: new[] { "OdontogramaId", "NumeroPieza" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Odontogramas_PacienteId_FechaRegistro",
                table: "Odontogramas",
                columns: new[] { "PacienteId", "FechaRegistro" });

            migrationBuilder.CreateIndex(
                name: "IX_OdontogramaSuperficies_OdontogramaDienteId_Superficie",
                table: "OdontogramaSuperficies",
                columns: new[] { "OdontogramaDienteId", "Superficie" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "OdontogramaSuperficies");

            migrationBuilder.DropTable(
                name: "OdontogramaDientes");

            migrationBuilder.DropTable(
                name: "Odontogramas");
        }
    }
}
