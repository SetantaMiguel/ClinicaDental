using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Clinica.Core.Models.WhatsApp;

public class WhatsAppConfiguracion
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    [Required]
    [MaxLength(60)]
    public string CodigoSistema { get; set; } = "CLINICA_DENTAL";

    [Required]
    [MaxLength(150)]
    public string NombreEmpresa { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string NombreCanal { get; set; } = string.Empty;

    [Required]
    [MaxLength(40)]
    public string Proveedor { get; set; } = "MetaCloud";

    [Required]
    [MaxLength(30)]
    public string NumeroTelefono { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? PhoneNumberId { get; set; }

    [MaxLength(100)]
    public string? WabaId { get; set; }

    [MaxLength(300)]
    public string? ApiBaseUrl { get; set; }

    [MaxLength(1000)]
    public string? AccessToken { get; set; }

    [MaxLength(200)]
    public string? WebhookVerifyToken { get; set; }

    [MaxLength(200)]
    public string? WebhookSecret { get; set; }

    public bool Activo { get; set; } = true;

    public bool EsPredeterminado { get; set; }

    [MaxLength(2000)]
    public string? MetadataJson { get; set; }

    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

    public DateTime FechaActualizacion { get; set; } = DateTime.UtcNow;

    [MaxLength(150)]
    public string UsuarioCreacion { get; set; } = string.Empty;

    public virtual ICollection<WhatsAppConversacion> Conversaciones { get; set; } = [];
}
