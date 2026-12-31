using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Clinica.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddWhatsAppModule : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "WhatsAppConfiguraciones",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CodigoSistema = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false, defaultValue: "CLINICA_DENTAL"),
                    NombreEmpresa = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    NombreCanal = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Proveedor = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false, defaultValue: "MetaCloud"),
                    NumeroTelefono = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    PhoneNumberId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    WabaId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    ApiBaseUrl = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    AccessToken = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    WebhookVerifyToken = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    WebhookSecret = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    Activo = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    EsPredeterminado = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                    MetadataJson = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    FechaCreacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    FechaActualizacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    UsuarioCreacion = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false, defaultValue: "")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WhatsAppConfiguraciones", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "WhatsAppConversaciones",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    WhatsAppConfiguracionId = table.Column<int>(type: "integer", nullable: false),
                    PacienteId = table.Column<int>(type: "integer", nullable: true),
                    ContactoTelefono = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    ContactoNombre = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false, defaultValue: ""),
                    UltimoMensaje = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false, defaultValue: ""),
                    UltimoMensajeFecha = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    UltimaDireccion = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false, defaultValue: "entrante"),
                    MensajesNoLeidos = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                    Estado = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false, defaultValue: "abierto"),
                    AsignadoA = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    FechaCreacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    FechaActualizacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WhatsAppConversaciones", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WhatsAppConversaciones_Pacientes_PacienteId",
                        column: x => x.PacienteId,
                        principalTable: "Pacientes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_WhatsAppConversaciones_WhatsAppConfiguraciones_WhatsAppConf~",
                        column: x => x.WhatsAppConfiguracionId,
                        principalTable: "WhatsAppConfiguraciones",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "WhatsAppMensajes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ConversacionId = table.Column<int>(type: "integer", nullable: false),
                    ExternalMessageId = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    Direccion = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    TipoMensaje = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false, defaultValue: "text"),
                    Contenido = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false, defaultValue: ""),
                    MediaUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    MediaMimeType = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    MediaNombreArchivo = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true),
                    EstadoEnvio = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false, defaultValue: "recibido"),
                    ErrorDetalle = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    RemitenteNombre = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    EnviadoPorUsuario = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    RawPayloadJson = table.Column<string>(type: "text", nullable: true),
                    FechaMensaje = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()"),
                    FechaCreacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "NOW()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WhatsAppMensajes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WhatsAppMensajes_WhatsAppConversaciones_ConversacionId",
                        column: x => x.ConversacionId,
                        principalTable: "WhatsAppConversaciones",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WhatsAppConfiguraciones_CodigoSistema_Activo_EsPredetermina~",
                table: "WhatsAppConfiguraciones",
                columns: new[] { "CodigoSistema", "Activo", "EsPredeterminado" });

            migrationBuilder.CreateIndex(
                name: "IX_WhatsAppConfiguraciones_CodigoSistema_NumeroTelefono",
                table: "WhatsAppConfiguraciones",
                columns: new[] { "CodigoSistema", "NumeroTelefono" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WhatsAppConfiguraciones_PhoneNumberId",
                table: "WhatsAppConfiguraciones",
                column: "PhoneNumberId");

            migrationBuilder.CreateIndex(
                name: "IX_WhatsAppConversaciones_PacienteId",
                table: "WhatsAppConversaciones",
                column: "PacienteId");

            migrationBuilder.CreateIndex(
                name: "IX_WhatsAppConversaciones_WhatsAppConfiguracionId_ContactoTele~",
                table: "WhatsAppConversaciones",
                columns: new[] { "WhatsAppConfiguracionId", "ContactoTelefono" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WhatsAppConversaciones_WhatsAppConfiguracionId_Estado_Ultim~",
                table: "WhatsAppConversaciones",
                columns: new[] { "WhatsAppConfiguracionId", "Estado", "UltimoMensajeFecha" });

            migrationBuilder.CreateIndex(
                name: "IX_WhatsAppMensajes_ConversacionId_FechaMensaje",
                table: "WhatsAppMensajes",
                columns: new[] { "ConversacionId", "FechaMensaje" });

            migrationBuilder.CreateIndex(
                name: "IX_WhatsAppMensajes_ExternalMessageId",
                table: "WhatsAppMensajes",
                column: "ExternalMessageId",
                unique: true,
                filter: "\"ExternalMessageId\" IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WhatsAppMensajes");

            migrationBuilder.DropTable(
                name: "WhatsAppConversaciones");

            migrationBuilder.DropTable(
                name: "WhatsAppConfiguraciones");
        }
    }
}
