using System.ComponentModel.DataAnnotations;

namespace Clinica.Core.DTOs.WhatsApp;

public class WhatsAppConversacionDTO
{
    public int Id { get; set; }
    public int WhatsAppConfiguracionId { get; set; }
    public string CodigoSistema { get; set; } = string.Empty;
    public string NombreCanal { get; set; } = string.Empty;
    public string NumeroEmpresa { get; set; } = string.Empty;
    public bool ConfiguracionActiva { get; set; }
    public int? PacienteId { get; set; }
    public string? PacienteNombre { get; set; }
    public string ContactoTelefono { get; set; } = string.Empty;
    public string ContactoNombre { get; set; } = string.Empty;
    public string UltimoMensaje { get; set; } = string.Empty;
    public DateTime UltimoMensajeFecha { get; set; }
    public string UltimaDireccion { get; set; } = "entrante";
    public int MensajesNoLeidos { get; set; }
    public string Estado { get; set; } = "abierto";
    public string? AsignadoA { get; set; }
    public DateTime FechaCreacion { get; set; }
    public DateTime FechaActualizacion { get; set; }
}

public class ConversacionFiltroDTO
{
    public int? ConfiguracionId { get; set; }
    public string? CodigoSistema { get; set; }
    public string? Estado { get; set; }
    public string? Busqueda { get; set; }
    public bool SoloNoLeidos { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 30;
}

public class CrearConversacionDTO
{
    public int? ConfiguracionId { get; set; }

    [MaxLength(60)]
    public string? CodigoSistema { get; set; }

    [Required]
    [MaxLength(30)]
    public string ContactoTelefono { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? ContactoNombre { get; set; }

    public int? PacienteId { get; set; }

    [MaxLength(4000)]
    public string? MensajeInicial { get; set; }
}

public class ActualizarEstadoConversacionDTO
{
    [Required]
    [MaxLength(20)]
    public string Estado { get; set; } = "abierto";

    [MaxLength(150)]
    public string? AsignadoA { get; set; }
}

public class VincularPacienteDTO
{
    public int? PacienteId { get; set; }
}

public class WhatsAppMensajeDTO
{
    public int Id { get; set; }
    public int ConversacionId { get; set; }
    public string? ExternalMessageId { get; set; }
    public string Direccion { get; set; } = "entrante";
    public string TipoMensaje { get; set; } = "text";
    public string Contenido { get; set; } = string.Empty;
    public string? MediaUrl { get; set; }
    public string? MediaMimeType { get; set; }
    public string? MediaNombreArchivo { get; set; }
    public string EstadoEnvio { get; set; } = "recibido";
    public string? ErrorDetalle { get; set; }
    public string? RemitenteNombre { get; set; }
    public string? EnviadoPorUsuario { get; set; }
    public DateTime FechaMensaje { get; set; }
    public DateTime FechaCreacion { get; set; }
}

public class EnviarMensajeWhatsAppDTO
{
    [Required]
    [MaxLength(4000)]
    public string Contenido { get; set; } = string.Empty;

    [MaxLength(30)]
    public string TipoMensaje { get; set; } = "text";

    [MaxLength(1000)]
    public string? MediaUrl { get; set; }

    [MaxLength(255)]
    public string? MediaNombreArchivo { get; set; }
}

public class WebhookMensajeEntranteDTO
{
    [MaxLength(30)]
    public string? NumeroEmpresa { get; set; }

    [MaxLength(100)]
    public string? PhoneNumberId { get; set; }

    [Required]
    [MaxLength(30)]
    public string ContactoTelefono { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? ContactoNombre { get; set; }

    [MaxLength(200)]
    public string? ExternalMessageId { get; set; }

    [MaxLength(20)]
    public string Direccion { get; set; } = "entrante";

    [MaxLength(30)]
    public string TipoMensaje { get; set; } = "text";

    [Required]
    [MaxLength(4000)]
    public string Contenido { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? MediaUrl { get; set; }

    [MaxLength(100)]
    public string? MediaMimeType { get; set; }

    [MaxLength(255)]
    public string? MediaNombreArchivo { get; set; }

    public DateTime? FechaMensaje { get; set; }

    public string? RawPayloadJson { get; set; }
}

public class WhatsAppResumenDTO
{
    public int TotalConfiguraciones { get; set; }
    public int ConfiguracionesActivas { get; set; }
    public int TotalConversaciones { get; set; }
    public int ConversacionesAbiertas { get; set; }
    public int TotalMensajesNoLeidos { get; set; }
}
