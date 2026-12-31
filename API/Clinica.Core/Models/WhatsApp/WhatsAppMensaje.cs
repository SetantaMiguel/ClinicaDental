using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Clinica.Core.Models.WhatsApp;

public class WhatsAppMensaje
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    public int ConversacionId { get; set; }

    public virtual WhatsAppConversacion? Conversacion { get; set; }

    [MaxLength(200)]
    public string? ExternalMessageId { get; set; }

    [Required]
    [MaxLength(20)]
    public string Direccion { get; set; } = "entrante";

    [Required]
    [MaxLength(30)]
    public string TipoMensaje { get; set; } = "text";

    [MaxLength(4000)]
    public string Contenido { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? MediaUrl { get; set; }

    [MaxLength(100)]
    public string? MediaMimeType { get; set; }

    [MaxLength(255)]
    public string? MediaNombreArchivo { get; set; }

    [Required]
    [MaxLength(20)]
    public string EstadoEnvio { get; set; } = "recibido";

    [MaxLength(1000)]
    public string? ErrorDetalle { get; set; }

    [MaxLength(150)]
    public string? RemitenteNombre { get; set; }

    [MaxLength(150)]
    public string? EnviadoPorUsuario { get; set; }

    public string? RawPayloadJson { get; set; }

    public DateTime FechaMensaje { get; set; } = DateTime.UtcNow;

    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
}
