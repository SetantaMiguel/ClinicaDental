using Clinica.Core.DTOs.WhatsApp;
using Clinica.Core.Models;

namespace Clinica.Services.IServices;

public interface IWhatsAppService
{
    // Configuraciones (multi-sistema / cambio de número en BD)
    Task<IReadOnlyList<WhatsAppConfiguracionDTO>> ObtenerConfiguracionesAsync(string? codigoSistema = null, bool soloActivas = false, CancellationToken cancellationToken = default);
    Task<WhatsAppConfiguracionDTO?> ObtenerConfiguracionPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<WhatsAppConfiguracionDTO> CrearConfiguracionAsync(GuardarWhatsAppConfiguracionDTO dto, string usuario, CancellationToken cancellationToken = default);
    Task<WhatsAppConfiguracionDTO?> ActualizarConfiguracionAsync(int id, GuardarWhatsAppConfiguracionDTO dto, string usuario, CancellationToken cancellationToken = default);
    Task<WhatsAppConfiguracionDTO?> ActualizarEstadoConfiguracionAsync(int id, bool activo, CancellationToken cancellationToken = default);
    Task<WhatsAppConfiguracionDTO?> EstablecerPredeterminadaAsync(int id, CancellationToken cancellationToken = default);
    Task<bool> EliminarConfiguracionAsync(int id, CancellationToken cancellationToken = default);
    Task<ResultadoPruebaConfiguracionDTO> ProbarConfiguracionAsync(int id, CancellationToken cancellationToken = default);

    // Resumen y conversaciones
    Task<WhatsAppResumenDTO> ObtenerResumenAsync(int? configuracionId = null, string? codigoSistema = null, CancellationToken cancellationToken = default);
    Task<PageResponse<WhatsAppConversacionDTO>> ObtenerConversacionesAsync(ConversacionFiltroDTO filtro, CancellationToken cancellationToken = default);
    Task<WhatsAppConversacionDTO?> ObtenerConversacionPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<WhatsAppConversacionDTO> CrearConversacionAsync(CrearConversacionDTO dto, string usuario, CancellationToken cancellationToken = default);
    Task<WhatsAppConversacionDTO?> ActualizarEstadoConversacionAsync(int id, ActualizarEstadoConversacionDTO dto, CancellationToken cancellationToken = default);
    Task<WhatsAppConversacionDTO?> VincularPacienteAsync(int id, int? pacienteId, CancellationToken cancellationToken = default);
    Task<bool> MarcarComoLeidaAsync(int id, CancellationToken cancellationToken = default);

    // Mensajes
    Task<IReadOnlyList<WhatsAppMensajeDTO>> ObtenerMensajesAsync(int conversacionId, int limit = 100, CancellationToken cancellationToken = default);
    Task<WhatsAppMensajeDTO> EnviarMensajeAsync(int conversacionId, EnviarMensajeWhatsAppDTO dto, string usuario, CancellationToken cancellationToken = default);

    // Webhooks multi-sistema / proveedores
    Task<bool> VerificarWebhookMetaAsync(string? codigoSistema, string? verifyToken, CancellationToken cancellationToken = default);
    Task<int> ProcesarWebhookMetaAsync(string? codigoSistema, string rawBody, string? signatureHeader, CancellationToken cancellationToken = default);
    Task<WhatsAppMensajeDTO> ProcesarWebhookGenericoAsync(string codigoSistema, string? webhookToken, WebhookMensajeEntranteDTO dto, CancellationToken cancellationToken = default);
}
