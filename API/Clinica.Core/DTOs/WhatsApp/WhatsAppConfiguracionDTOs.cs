using System.ComponentModel.DataAnnotations;

namespace Clinica.Core.DTOs.WhatsApp;

public class WhatsAppConfiguracionDTO
{
    public int Id { get; set; }
    public string CodigoSistema { get; set; } = string.Empty;
    public string NombreEmpresa { get; set; } = string.Empty;
    public string NombreCanal { get; set; } = string.Empty;
    public string Proveedor { get; set; } = "MetaCloud";
    public string NumeroTelefono { get; set; } = string.Empty;
    public string? PhoneNumberId { get; set; }
    public string? WabaId { get; set; }
    public string? ApiBaseUrl { get; set; }
    public bool TieneAccessToken { get; set; }
    public string? AccessTokenEnmascarado { get; set; }
    public bool TieneWebhookVerifyToken { get; set; }
    public string? WebhookVerifyTokenEnmascarado { get; set; }
    public bool TieneWebhookSecret { get; set; }
    public string? WebhookSecretEnmascarado { get; set; }
    public bool Activo { get; set; }
    public bool EsPredeterminado { get; set; }
    public string? MetadataJson { get; set; }
    public DateTime FechaCreacion { get; set; }
    public DateTime FechaActualizacion { get; set; }
    public string UsuarioCreacion { get; set; } = string.Empty;
    public int TotalConversaciones { get; set; }
    public int TotalNoLeidos { get; set; }
    public string WebhookPathMeta { get; set; } = string.Empty;
    public string WebhookPathInbound { get; set; } = string.Empty;
}

public class GuardarWhatsAppConfiguracionDTO
{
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

    /// <summary>
    /// En actualización, si se deja vacío o nulo se conserva el valor actual en BD.
    /// </summary>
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
}

public class ActualizarEstadoConfiguracionDTO
{
    public bool Activo { get; set; }
}

public class ResultadoPruebaConfiguracionDTO
{
    public bool Exitoso { get; set; }
    public string Mensaje { get; set; } = string.Empty;
    public string? Proveedor { get; set; }
    public string? Detalle { get; set; }
}
