using System.Text;
using Clinica.Core.DTOs.WhatsApp;
using Clinica.Core.Models;
using Clinica.Services.IServices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinica.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class WhatsAppController(IWhatsAppService whatsAppService) : ControllerBase
{
    private readonly IWhatsAppService _whatsAppService = whatsAppService;

    #region Configuraciones

    [HttpGet("configuraciones")]
    public async Task<ActionResult<IReadOnlyList<WhatsAppConfiguracionDTO>>> GetConfiguraciones(
        [FromQuery] string? codigoSistema,
        [FromQuery] bool soloActivas = false,
        CancellationToken cancellationToken = default)
    {
        var items = await _whatsAppService.ObtenerConfiguracionesAsync(codigoSistema, soloActivas, cancellationToken);
        return Ok(items);
    }

    [HttpGet("configuraciones/{id:int}")]
    public async Task<ActionResult<WhatsAppConfiguracionDTO>> GetConfiguracionById(int id, CancellationToken cancellationToken)
    {
        var item = await _whatsAppService.ObtenerConfiguracionPorIdAsync(id, cancellationToken);
        if (item is null)
            return NotFound(new { message = $"Configuración WhatsApp con ID {id} no encontrada." });

        return Ok(item);
    }

    [HttpPost("configuraciones")]
    public async Task<ActionResult<WhatsAppConfiguracionDTO>> CreateConfiguracion(
        [FromBody] GuardarWhatsAppConfiguracionDTO dto,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        try
        {
            var usuario = User?.Identity?.Name ?? string.Empty;
            var creada = await _whatsAppService.CrearConfiguracionAsync(dto, usuario, cancellationToken);
            return CreatedAtAction(nameof(GetConfiguracionById), new { id = creada.Id }, creada);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("configuraciones/{id:int}")]
    public async Task<ActionResult<WhatsAppConfiguracionDTO>> UpdateConfiguracion(
        int id,
        [FromBody] GuardarWhatsAppConfiguracionDTO dto,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        try
        {
            var usuario = User?.Identity?.Name ?? string.Empty;
            var actualizada = await _whatsAppService.ActualizarConfiguracionAsync(id, dto, usuario, cancellationToken);
            if (actualizada is null)
                return NotFound(new { message = $"Configuración WhatsApp con ID {id} no encontrada." });

            return Ok(actualizada);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPatch("configuraciones/{id:int}/estado")]
    public async Task<ActionResult<WhatsAppConfiguracionDTO>> UpdateEstadoConfiguracion(
        int id,
        [FromBody] ActualizarEstadoConfiguracionDTO dto,
        CancellationToken cancellationToken)
    {
        var actualizada = await _whatsAppService.ActualizarEstadoConfiguracionAsync(id, dto.Activo, cancellationToken);
        if (actualizada is null)
            return NotFound(new { message = $"Configuración WhatsApp con ID {id} no encontrada." });

        return Ok(actualizada);
    }

    [HttpPatch("configuraciones/{id:int}/predeterminado")]
    public async Task<ActionResult<WhatsAppConfiguracionDTO>> SetPredeterminada(int id, CancellationToken cancellationToken)
    {
        var actualizada = await _whatsAppService.EstablecerPredeterminadaAsync(id, cancellationToken);
        if (actualizada is null)
            return NotFound(new { message = $"Configuración WhatsApp con ID {id} no encontrada." });

        return Ok(actualizada);
    }

    [HttpPost("configuraciones/{id:int}/probar")]
    public async Task<ActionResult<ResultadoPruebaConfiguracionDTO>> ProbarConfiguracion(int id, CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _whatsAppService.ProbarConfiguracionAsync(id, cancellationToken);
            return Ok(resultado);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpDelete("configuraciones/{id:int}")]
    public async Task<IActionResult> DeleteConfiguracion(int id, CancellationToken cancellationToken)
    {
        try
        {
            var eliminada = await _whatsAppService.EliminarConfiguracionAsync(id, cancellationToken);
            if (!eliminada)
                return NotFound(new { message = $"Configuración WhatsApp con ID {id} no encontrada." });

            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    #endregion

    #region Chats / Conversaciones / Mensajes

    [HttpGet("resumen")]
    public async Task<ActionResult<WhatsAppResumenDTO>> GetResumen(
        [FromQuery] int? configuracionId,
        [FromQuery] string? codigoSistema,
        CancellationToken cancellationToken)
    {
        var resumen = await _whatsAppService.ObtenerResumenAsync(configuracionId, codigoSistema, cancellationToken);
        return Ok(resumen);
    }

    [HttpGet("conversaciones")]
    public async Task<ActionResult<PageResponse<WhatsAppConversacionDTO>>> GetConversaciones(
        [FromQuery] ConversacionFiltroDTO filtro,
        CancellationToken cancellationToken)
    {
        var result = await _whatsAppService.ObtenerConversacionesAsync(filtro, cancellationToken);
        return Ok(result);
    }

    [HttpGet("conversaciones/{id:int}")]
    public async Task<ActionResult<WhatsAppConversacionDTO>> GetConversacionById(int id, CancellationToken cancellationToken)
    {
        var item = await _whatsAppService.ObtenerConversacionPorIdAsync(id, cancellationToken);
        if (item is null)
            return NotFound(new { message = $"Conversación con ID {id} no encontrada." });

        return Ok(item);
    }

    [HttpPost("conversaciones")]
    public async Task<ActionResult<WhatsAppConversacionDTO>> CreateConversacion(
        [FromBody] CrearConversacionDTO dto,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        try
        {
            var usuario = User?.Identity?.Name ?? string.Empty;
            var creada = await _whatsAppService.CrearConversacionAsync(dto, usuario, cancellationToken);
            return CreatedAtAction(nameof(GetConversacionById), new { id = creada.Id }, creada);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPatch("conversaciones/{id:int}/estado")]
    public async Task<ActionResult<WhatsAppConversacionDTO>> UpdateEstadoConversacion(
        int id,
        [FromBody] ActualizarEstadoConversacionDTO dto,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        try
        {
            var actualizada = await _whatsAppService.ActualizarEstadoConversacionAsync(id, dto, cancellationToken);
            if (actualizada is null)
                return NotFound(new { message = $"Conversación con ID {id} no encontrada." });

            return Ok(actualizada);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPatch("conversaciones/{id:int}/paciente")]
    public async Task<ActionResult<WhatsAppConversacionDTO>> VincularPaciente(
        int id,
        [FromBody] VincularPacienteDTO dto,
        CancellationToken cancellationToken)
    {
        try
        {
            var actualizada = await _whatsAppService.VincularPacienteAsync(id, dto.PacienteId, cancellationToken);
            if (actualizada is null)
                return NotFound(new { message = $"Conversación con ID {id} no encontrada." });

            return Ok(actualizada);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpPatch("conversaciones/{id:int}/leer")]
    public async Task<IActionResult> MarcarComoLeida(int id, CancellationToken cancellationToken)
    {
        var ok = await _whatsAppService.MarcarComoLeidaAsync(id, cancellationToken);
        if (!ok)
            return NotFound(new { message = $"Conversación con ID {id} no encontrada." });

        return NoContent();
    }

    [HttpGet("conversaciones/{id:int}/mensajes")]
    public async Task<ActionResult<IReadOnlyList<WhatsAppMensajeDTO>>> GetMensajes(
        int id,
        [FromQuery] int limit = 100,
        CancellationToken cancellationToken = default)
    {
        var mensajes = await _whatsAppService.ObtenerMensajesAsync(id, limit, cancellationToken);
        return Ok(mensajes);
    }

    [HttpPost("conversaciones/{id:int}/mensajes")]
    public async Task<ActionResult<WhatsAppMensajeDTO>> EnviarMensaje(
        int id,
        [FromBody] EnviarMensajeWhatsAppDTO dto,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        try
        {
            var usuario = User?.Identity?.Name ?? string.Empty;
            var mensaje = await _whatsAppService.EnviarMensajeAsync(id, dto, usuario, cancellationToken);
            return Ok(mensaje);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    #endregion

    #region Webhooks Públicos (validados con tokens en BD)

    [AllowAnonymous]
    [HttpGet("webhook")]
    [HttpGet("webhook/{codigoSistema}")]
    public async Task<IActionResult> VerifyMetaWebhook(
        string? codigoSistema,
        [FromQuery(Name = "hub.mode")] string? mode,
        [FromQuery(Name = "hub.verify_token")] string? verifyToken,
        [FromQuery(Name = "hub.challenge")] string? challenge,
        CancellationToken cancellationToken)
    {
        if (string.Equals(mode, "subscribe", StringComparison.OrdinalIgnoreCase) &&
            await _whatsAppService.VerificarWebhookMetaAsync(codigoSistema, verifyToken, cancellationToken))
        {
            return Content(challenge ?? string.Empty, "text/plain", Encoding.UTF8);
        }

        return Unauthorized(new { message = "Token de verificación de webhook inválido." });
    }

    [AllowAnonymous]
    [HttpPost("webhook")]
    [HttpPost("webhook/{codigoSistema}")]
    public async Task<IActionResult> ReceiveMetaWebhook(string? codigoSistema, CancellationToken cancellationToken)
    {
        using var reader = new StreamReader(Request.Body, Encoding.UTF8);
        var rawBody = await reader.ReadToEndAsync(cancellationToken);
        var signature = Request.Headers["X-Hub-Signature-256"].FirstOrDefault();

        try
        {
            var procesados = await _whatsAppService.ProcesarWebhookMetaAsync(codigoSistema, rawBody, signature, cancellationToken);
            return Ok(new { received = true, processed = procesados });
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { message = ex.Message });
        }
        catch (System.Text.Json.JsonException)
        {
            return BadRequest(new { message = "Payload JSON inválido." });
        }
    }

    [AllowAnonymous]
    [HttpPost("webhook/{codigoSistema}/inbound")]
    public async Task<ActionResult<WhatsAppMensajeDTO>> ReceiveGenericInbound(
        string codigoSistema,
        [FromBody] WebhookMensajeEntranteDTO dto,
        [FromQuery] string? token,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var headerToken = Request.Headers["X-Webhook-Token"].FirstOrDefault() ?? token;

        try
        {
            var mensaje = await _whatsAppService.ProcesarWebhookGenericoAsync(codigoSistema, headerToken, dto, cancellationToken);
            return Ok(mensaje);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { message = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    #endregion
}
