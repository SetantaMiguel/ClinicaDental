using Clinica.Core.Models;
using Clinica.Core.Models.Identity;
using Clinica.Core.Models.WhatsApp;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Clinica.Data;

public class ClinicaContext(DbContextOptions<ClinicaContext> options) : IdentityDbContext<Usuario>(options)
{
    public DbSet<Pacientes> Pacientes { get; set; }
    public DbSet<CatalogoCitas> CatalogoCitas { get; set; }
    public DbSet<CatalogoEstadoCita> CatalogoEstadoCita { get; set; }
    public DbSet<Citas> Citas { get; set; }
    public DbSet<CitaRecibo> CitasRecibo { get; set; }
    public DbSet<Moneda> Monedas { get; set; }
    public DbSet<CitaDetalleCatalogo> CitaDetallesCatalogo { get; set; }
    public DbSet<Odontograma> Odontogramas { get; set; }
    public DbSet<OdontogramaDiente> OdontogramaDientes { get; set; }
    public DbSet<OdontogramaSuperficie> OdontogramaSuperficies { get; set; }
    public DbSet<WhatsAppConfiguracion> WhatsAppConfiguraciones { get; set; }
    public DbSet<WhatsAppConversacion> WhatsAppConversaciones { get; set; }
    public DbSet<WhatsAppMensaje> WhatsAppMensajes { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
  
        modelBuilder.Entity<Pacientes>(entity =>
        {
            entity.ToTable("Pacientes");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.Nombre)
              .IsRequired()
              .HasMaxLength(100);
            entity.Property(e => e.Apellido)
              .IsRequired()
              .HasMaxLength(100);
            entity.Property(e => e.FechaNacimiento)
              .IsRequired(false);
            entity.Property(e => e.Telefono)
              .HasMaxLength(20);
            entity.Property(e => e.Email)
              .HasMaxLength(200);
            // Configuración unificada y corregida
            entity.Property(e => e.FIngreso)
            .IsRequired() // o false, según lo que realmente necesites
            .HasDefaultValueSql("NOW()"); // Para SQL Server
        });

        modelBuilder.Entity<CatalogoCitas>(entity =>
        {
            entity.ToTable("CatalogoCitas");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.NombreCita)
              .IsRequired()
              .HasMaxLength(100);
            entity.Property(e => e.Descripcion)
              .IsRequired()
              .HasMaxLength(500);
            entity.Property(e => e.Vigente)
              .IsRequired();
        });

        modelBuilder.Entity<CatalogoEstadoCita>(entity =>
        {
            entity.ToTable("CatalogoEstadoCita");
            entity.HasKey(e => e.Codigo);
            entity.Property(e => e.Codigo)
                .IsRequired()
                .HasMaxLength(1);
            entity.Property(e => e.Descripcion)
                .IsRequired()
                .HasMaxLength(30);
            entity.Property(e => e.Estado)
                .IsRequired();
        });

        modelBuilder.Entity<Moneda>(entity =>
        {
            entity.ToTable("Moneda");
            entity.HasKey(e => e.IdMoneda);
            entity.Property(e => e.IdMoneda)
            .IsRequired()
            .HasMaxLength(1);
            entity.Property(e=>e.MonedaSimbolo)
            .IsRequired()
            .HasMaxLength(3);
            entity.Property(e=>e.MonedaDescripcion)
            .IsRequired()
            .HasMaxLength(10);
        });

        modelBuilder.Entity<CitaRecibo>(entity =>
        {
            entity.ToTable("CitaRecibo");
            entity.HasKey(e => e.IdRecibo);
            entity.Property(e => e.IdRecibo).ValueGeneratedOnAdd();
            entity.Property(e => e.CitaId)
                .IsRequired();
            entity.Property(e => e.MontoNeto)
                .IsRequired();
            entity.Property(e => e.Observaciones)
                .HasMaxLength(500);
            entity.Property(e => e.MedioPago)
                .IsRequired();

            entity.HasOne(cr => cr.Cita)
                .WithMany()
                .HasForeignKey(cr => cr.CitaId)
                .OnDelete(DeleteBehavior.Cascade); // Si se elimina una cita, se eliminan sus recibos asociados

            entity.HasOne(m => m.Moneda)
            .WithMany()
            .HasForeignKey(m=>m.IdMoneda)
            .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Citas>(entity =>
            {
                // 1. Nombre de la tabla y clave primaria
                entity.ToTable("Citas");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).ValueGeneratedOnAdd();

                // 2. Propiedades obligatorias
                entity.Property(e => e.FechaInicio)
                    .IsRequired();

                entity.Property(e => e.FechaFin)
                    .IsRequired();

                entity.HasOne(c => c.Paciente)
                    .WithMany(p => p.ListaCitas)
                    .HasForeignKey(c => c.PacienteId)
                    .OnDelete(DeleteBehavior.Restrict); // Evita borrar todas las citas si se elimina un paciente
                    
                entity.HasOne(c => c.Recibo)
                    .WithOne(r => r.Cita)
                    .HasForeignKey<CitaRecibo>(r => r.CitaId)
                    .OnDelete(DeleteBehavior.Restrict);
                    
                entity.HasOne(c => c.EstadoCita)
                .WithMany() // No hay colección inversa en CatalogoEstadoCita
                .HasForeignKey(c => c.EstadoCitaCodigo)
                .OnDelete(DeleteBehavior.Restrict); // Evita borrar todas las citas si se elimina un estado de cita
            });

        modelBuilder.Entity<CitaDetalleCatalogo>(entity =>
        {
            entity.ToTable("CitaDetalleCatalogo");
            entity.HasKey(e => new { e.CitaId, e.CatalogoCitaId });

            entity.HasOne(cd => cd.Cita)
                .WithMany(c => c.TiposCita)
                .HasForeignKey(cd => cd.CitaId)
                .OnDelete(DeleteBehavior.Cascade); // Si se elimina una cita, se eliminan sus detalles asociados

            entity.HasOne(cd => cd.CatalogoCita)
                .WithMany() // No hay colección inversa en CatalogoCitas
                .HasForeignKey(cd => cd.CatalogoCitaId)
                .OnDelete(DeleteBehavior.Restrict); // Evita borrar todos los detalles si se elimina un tipo de cita
        });

        modelBuilder.Entity<Odontograma>(entity =>
        {
            entity.ToTable("Odontogramas");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.TipoDenticion)
                .IsRequired()
                .HasMaxLength(20)
                .HasDefaultValue("adulto");
            entity.Property(e => e.Observaciones)
                .HasMaxLength(1000)
                .HasDefaultValue(string.Empty);
            entity.Property(e => e.UsuarioCreacion)
                .HasMaxLength(150)
                .HasDefaultValue(string.Empty);
            entity.Property(e => e.FechaRegistro)
                .IsRequired()
                .HasDefaultValueSql("NOW()");
            entity.Property(e => e.FechaActualizacion)
                .IsRequired()
                .HasDefaultValueSql("NOW()");

            entity.HasOne(o => o.Paciente)
                .WithMany(p => p.Odontogramas)
                .HasForeignKey(o => o.PacienteId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(o => new { o.PacienteId, o.FechaRegistro });
        });

        modelBuilder.Entity<OdontogramaDiente>(entity =>
        {
            entity.ToTable("OdontogramaDientes");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.NumeroPieza)
                .IsRequired();
            entity.Property(e => e.EstadoGeneral)
                .IsRequired()
                .HasMaxLength(40)
                .HasDefaultValue("sano");
            entity.Property(e => e.Observaciones)
                .HasMaxLength(500)
                .HasDefaultValue(string.Empty);
            entity.Property(e => e.FechaModificacion)
                .IsRequired()
                .HasDefaultValueSql("NOW()");

            entity.HasOne(d => d.Odontograma)
                .WithMany(o => o.Dientes)
                .HasForeignKey(d => d.OdontogramaId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(d => new { d.OdontogramaId, d.NumeroPieza })
                .IsUnique();
        });

        modelBuilder.Entity<OdontogramaSuperficie>(entity =>
        {
            entity.ToTable("OdontogramaSuperficies");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.Superficie)
                .IsRequired()
                .HasMaxLength(20);
            entity.Property(e => e.Estado)
                .IsRequired()
                .HasMaxLength(40)
                .HasDefaultValue("sano");
            entity.Property(e => e.Observacion)
                .HasMaxLength(300)
                .IsRequired(false);
            entity.Property(e => e.FechaModificacion)
                .IsRequired()
                .HasDefaultValueSql("NOW()");

            entity.HasOne(s => s.Diente)
                .WithMany(d => d.Superficies)
                .HasForeignKey(s => s.OdontogramaDienteId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(s => new { s.OdontogramaDienteId, s.Superficie })
                .IsUnique();
        });

        modelBuilder.Entity<WhatsAppConfiguracion>(entity =>
        {
            entity.ToTable("WhatsAppConfiguraciones");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.CodigoSistema)
                .IsRequired()
                .HasMaxLength(60)
                .HasDefaultValue("CLINICA_DENTAL");
            entity.Property(e => e.NombreEmpresa)
                .IsRequired()
                .HasMaxLength(150);
            entity.Property(e => e.NombreCanal)
                .IsRequired()
                .HasMaxLength(100);
            entity.Property(e => e.Proveedor)
                .IsRequired()
                .HasMaxLength(40)
                .HasDefaultValue("MetaCloud");
            entity.Property(e => e.NumeroTelefono)
                .IsRequired()
                .HasMaxLength(30);
            entity.Property(e => e.PhoneNumberId)
                .HasMaxLength(100);
            entity.Property(e => e.WabaId)
                .HasMaxLength(100);
            entity.Property(e => e.ApiBaseUrl)
                .HasMaxLength(300);
            entity.Property(e => e.AccessToken)
                .HasMaxLength(1000);
            entity.Property(e => e.WebhookVerifyToken)
                .HasMaxLength(200);
            entity.Property(e => e.WebhookSecret)
                .HasMaxLength(200);
            entity.Property(e => e.Activo)
                .IsRequired()
                .HasDefaultValue(true);
            entity.Property(e => e.EsPredeterminado)
                .IsRequired()
                .HasDefaultValue(false);
            entity.Property(e => e.MetadataJson)
                .HasMaxLength(2000);
            entity.Property(e => e.UsuarioCreacion)
                .HasMaxLength(150)
                .HasDefaultValue(string.Empty);
            entity.Property(e => e.FechaCreacion)
                .IsRequired()
                .HasDefaultValueSql("NOW()");
            entity.Property(e => e.FechaActualizacion)
                .IsRequired()
                .HasDefaultValueSql("NOW()");

            entity.HasIndex(e => new { e.CodigoSistema, e.NumeroTelefono })
                .IsUnique();
            entity.HasIndex(e => new { e.CodigoSistema, e.Activo, e.EsPredeterminado });
            entity.HasIndex(e => e.PhoneNumberId);
        });

        modelBuilder.Entity<WhatsAppConversacion>(entity =>
        {
            entity.ToTable("WhatsAppConversaciones");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.ContactoTelefono)
                .IsRequired()
                .HasMaxLength(30);
            entity.Property(e => e.ContactoNombre)
                .HasMaxLength(150)
                .HasDefaultValue(string.Empty);
            entity.Property(e => e.UltimoMensaje)
                .HasMaxLength(1000)
                .HasDefaultValue(string.Empty);
            entity.Property(e => e.UltimoMensajeFecha)
                .IsRequired()
                .HasDefaultValueSql("NOW()");
            entity.Property(e => e.UltimaDireccion)
                .IsRequired()
                .HasMaxLength(20)
                .HasDefaultValue("entrante");
            entity.Property(e => e.MensajesNoLeidos)
                .IsRequired()
                .HasDefaultValue(0);
            entity.Property(e => e.Estado)
                .IsRequired()
                .HasMaxLength(20)
                .HasDefaultValue("abierto");
            entity.Property(e => e.AsignadoA)
                .HasMaxLength(150);
            entity.Property(e => e.FechaCreacion)
                .IsRequired()
                .HasDefaultValueSql("NOW()");
            entity.Property(e => e.FechaActualizacion)
                .IsRequired()
                .HasDefaultValueSql("NOW()");

            entity.HasOne(c => c.Configuracion)
                .WithMany(cfg => cfg.Conversaciones)
                .HasForeignKey(c => c.WhatsAppConfiguracionId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(c => c.Paciente)
                .WithMany()
                .HasForeignKey(c => c.PacienteId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(e => new { e.WhatsAppConfiguracionId, e.ContactoTelefono })
                .IsUnique();
            entity.HasIndex(e => new { e.WhatsAppConfiguracionId, e.Estado, e.UltimoMensajeFecha });
        });

        modelBuilder.Entity<WhatsAppMensaje>(entity =>
        {
            entity.ToTable("WhatsAppMensajes");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.ExternalMessageId)
                .HasMaxLength(200);
            entity.Property(e => e.Direccion)
                .IsRequired()
                .HasMaxLength(20);
            entity.Property(e => e.TipoMensaje)
                .IsRequired()
                .HasMaxLength(30)
                .HasDefaultValue("text");
            entity.Property(e => e.Contenido)
                .IsRequired()
                .HasMaxLength(4000)
                .HasDefaultValue(string.Empty);
            entity.Property(e => e.MediaUrl)
                .HasMaxLength(1000);
            entity.Property(e => e.MediaMimeType)
                .HasMaxLength(100);
            entity.Property(e => e.MediaNombreArchivo)
                .HasMaxLength(255);
            entity.Property(e => e.EstadoEnvio)
                .IsRequired()
                .HasMaxLength(20)
                .HasDefaultValue("recibido");
            entity.Property(e => e.ErrorDetalle)
                .HasMaxLength(1000);
            entity.Property(e => e.RemitenteNombre)
                .HasMaxLength(150);
            entity.Property(e => e.EnviadoPorUsuario)
                .HasMaxLength(150);
            entity.Property(e => e.FechaMensaje)
                .IsRequired()
                .HasDefaultValueSql("NOW()");
            entity.Property(e => e.FechaCreacion)
                .IsRequired()
                .HasDefaultValueSql("NOW()");

            entity.HasOne(m => m.Conversacion)
                .WithMany(c => c.Mensajes)
                .HasForeignKey(m => m.ConversacionId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(e => new { e.ConversacionId, e.FechaMensaje });
            entity.HasIndex(e => e.ExternalMessageId)
                .IsUnique()
                .HasFilter("\"ExternalMessageId\" IS NOT NULL");
        });

        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            var properties = entityType.GetProperties()
                .Where(p => p.ClrType == typeof(DateTime) || p.ClrType == typeof(DateTime?));

            foreach (var property in properties)
            {
                property.SetValueConverter(new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<DateTime, DateTime>(
                    v => v.Kind == DateTimeKind.Utc ? v : v.ToUniversalTime(),
                    v => DateTime.SpecifyKind(v, DateTimeKind.Utc)));
            }
        }

    }
}

