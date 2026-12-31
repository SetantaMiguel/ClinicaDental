using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Clinica.Core.DTOs.WhatsApp;
using Clinica.Core.Models;
using Clinica.Core.Models.WhatsApp;
using Clinica.Data;
using Clinica.Services.IServices;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Clinica.Services.Services;

public class WhatsAppService(
    ClinicaContext context,
    ILogger<WhatsAppService> logger) : IWhatsAppService
{
    private const string DefaultMetaBaseUrl = "https://graph.facebook.com/v21.0";

    private static readonly HttpClient SharedHttpClient = new()
    {
        Timeout = TimeSpan.FromSeconds(20)
    };

    private static readonly HashSet<string> ProveedoresValidos = new(StringComparer.OrdinalIgnoreCase)
    {
        "MetaCloud",
        "Evolution",
        "Twilio",
        "Custom"
    };

    private static readonly HashSet<string> EstadosConversacionValidos = new(StringComparer.OrdinalIgnoreCase)
    {
        "abierto",
        "resuelto",
        "archivado"
    };

    private readonly ClinicaContext _context = context;
    private readonly ILogger<WhatsAppService> _logger = logger;

    #region Configuraciones

    public async Task<IReadOnlyList<WhatsAppConfiguracionDTO>> ObtenerConfiguracionesAsync(
        string? codigoSistema = null,
        bool soloActivas = false,
        CancellationToken cancellationToken = default)
    {
        var query = _context.WhatsAppConfiguraciones.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(codigoSistema))
        {
            var codigoNorm = NormalizarCodigoSistema(codigoSistema);
            query = query.Where(c => c.CodigoSistema == codigoNorm);
        }

        if (soloActivas)
        {
            query = query.Where(c => c.Activo);
        }

        var configs = await query
            .OrderByDescending(c => c.Activo)
            .ThenByDescending(c => c.EsPredeterminado)
            .ThenBy(c => c.CodigoSistema)
            .ThenBy(c => c.NombreCanal)
            .ToListAsync(cancellationToken);

        var configIds = configs.Select(c => c.Id).ToList();
        var stats = await _context.WhatsAppConversaciones
            .AsNoTracking()
            .Where(c => configIds.Contains(c.WhatsAppConfiguracionId))
            .GroupBy(c => c.WhatsAppConfiguracionId)
            .Select(g => new
            {
                ConfigId = g.Key,
                TotalConversaciones = g.Count(),
                TotalNoLeidos = g.Sum(x => x.MensajesNoLeidos)
            })
            .ToDictionaryAsync(x => x.ConfigId, cancellationToken);

        return configs.Select(cfg =>
        {
            stats.TryGetValue(cfg.Id, out var stat);
            return MapearConfiguracionADto(cfg, stat?.TotalConversaciones ?? 0, stat?.TotalNoLeidos ?? 0);
        }).ToList();
    }

    public async Task<WhatsAppConfiguracionDTO?> ObtenerConfiguracionPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var cfg = await _context.WhatsAppConfiguraciones
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (cfg is null) return null;

        var totalConversaciones = await _context.WhatsAppConversaciones
            .AsNoTracking()
            .CountAsync(c => c.WhatsAppConfiguracionId == id, cancellationToken);

        var totalNoLeidos = await _context.WhatsAppConversaciones
            .AsNoTracking()
            .Where(c => c.WhatsAppConfiguracionId == id)
            .SumAsync(c => (int?)c.MensajesNoLeidos, cancellationToken) ?? 0;

        return MapearConfiguracionADto(cfg, totalConversaciones, totalNoLeidos);
    }

    public async Task<WhatsAppConfiguracionDTO> CrearConfiguracionAsync(
        GuardarWhatsAppConfiguracionDTO dto,
        string usuario,
        CancellationToken cancellationToken = default)
    {
        var codigoSistema = NormalizarCodigoSistema(dto.CodigoSistema);
        var proveedor = NormalizarProveedor(dto.Proveedor);
        var telefono = NormalizarTelefono(dto.NumeroTelefono);

        if (string.IsNullOrWhiteSpace(telefono))
        {
            throw new ArgumentException("El número de teléfono de la empresa es requerido.");
        }

        ValidarMetadataJson(dto.MetadataJson);

        var existeDuplicado = await _context.WhatsAppConfiguraciones
            .AnyAsync(c => c.CodigoSistema == codigoSistema && c.NumeroTelefono == telefono, cancellationToken);

        if (existeDuplicado)
        {
            throw new InvalidOperationException(
                $"Ya existe una configuración registrada para el sistema '{codigoSistema}' con el número '{telefono}'.");
        }

        var ahora = DateTime.UtcNow;
        var tieneOtrasEnSistema = await _context.WhatsAppConfiguraciones
            .AnyAsync(c => c.CodigoSistema == codigoSistema, cancellationToken);

        var esPredeterminado = dto.EsPredeterminado || !tieneOtrasEnSistema;

        if (esPredeterminado)
        {
            await DesmarcarPredeterminadasAsync(codigoSistema, null, cancellationToken);
        }

        var entity = new WhatsAppConfiguracion
        {
            CodigoSistema = codigoSistema,
            NombreEmpresa = dto.NombreEmpresa.Trim(),
            NombreCanal = dto.NombreCanal.Trim(),
            Proveedor = proveedor,
            NumeroTelefono = telefono,
            PhoneNumberId = LimpiarNullable(dto.PhoneNumberId),
            WabaId = LimpiarNullable(dto.WabaId),
            ApiBaseUrl = LimpiarUrl(dto.ApiBaseUrl),
            AccessToken = LimpiarNullable(dto.AccessToken),
            WebhookVerifyToken = LimpiarNullable(dto.WebhookVerifyToken),
            WebhookSecret = LimpiarNullable(dto.WebhookSecret),
            Activo = dto.Activo,
            EsPredeterminado = esPredeterminado,
            MetadataJson = LimpiarNullable(dto.MetadataJson),
            FechaCreacion = ahora,
            FechaActualizacion = ahora,
            UsuarioCreacion = usuario
        };

        _context.WhatsAppConfiguraciones.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        return MapearConfiguracionADto(entity, 0, 0);
    }

    public async Task<WhatsAppConfiguracionDTO?> ActualizarConfiguracionAsync(
        int id,
        GuardarWhatsAppConfiguracionDTO dto,
        string usuario,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.WhatsAppConfiguraciones
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (entity is null) return null;

        var codigoSistema = NormalizarCodigoSistema(dto.CodigoSistema);
        var proveedor = NormalizarProveedor(dto.Proveedor);
        var telefono = NormalizarTelefono(dto.NumeroTelefono);

        if (string.IsNullOrWhiteSpace(telefono))
        {
            throw new ArgumentException("El número de teléfono de la empresa es requerido.");
        }

        ValidarMetadataJson(dto.MetadataJson);

        var existeDuplicado = await _context.WhatsAppConfiguraciones
            .AnyAsync(c => c.Id != id && c.CodigoSistema == codigoSistema && c.NumeroTelefono == telefono, cancellationToken);

        if (existeDuplicado)
        {
            throw new InvalidOperationException(
                $"Ya existe otra configuración en el sistema '{codigoSistema}' con el número '{telefono}'.");
        }

        if (dto.EsPredeterminado)
        {
            await DesmarcarPredeterminadasAsync(codigoSistema, id, cancellationToken);
        }

        entity.CodigoSistema = codigoSistema;
        entity.NombreEmpresa = dto.NombreEmpresa.Trim();
        entity.NombreCanal = dto.NombreCanal.Trim();
        entity.Proveedor = proveedor;
        entity.NumeroTelefono = telefono;
        entity.PhoneNumberId = LimpiarNullable(dto.PhoneNumberId);
        entity.WabaId = LimpiarNullable(dto.WabaId);
        entity.ApiBaseUrl = LimpiarUrl(dto.ApiBaseUrl);

        // Conservar secretos si el usuario no envió un valor nuevo
        if (!string.IsNullOrWhiteSpace(dto.AccessToken))
        {
            entity.AccessToken = dto.AccessToken.Trim();
        }
        if (!string.IsNullOrWhiteSpace(dto.WebhookVerifyToken))
        {
            entity.WebhookVerifyToken = dto.WebhookVerifyToken.Trim();
        }
        if (!string.IsNullOrWhiteSpace(dto.WebhookSecret))
        {
            entity.WebhookSecret = dto.WebhookSecret.Trim();
        }

        entity.Activo = dto.Activo;
        entity.EsPredeterminado = dto.EsPredeterminado;
        entity.MetadataJson = LimpiarNullable(dto.MetadataJson);
        entity.FechaActualizacion = DateTime.UtcNow;

        if (string.IsNullOrWhiteSpace(entity.UsuarioCreacion) && !string.IsNullOrWhiteSpace(usuario))
        {
            entity.UsuarioCreacion = usuario;
        }

        await _context.SaveChangesAsync(cancellationToken);

        return await ObtenerConfiguracionPorIdAsync(id, cancellationToken);
    }

    public async Task<WhatsAppConfiguracionDTO?> ActualizarEstadoConfiguracionAsync(
        int id,
        bool activo,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.WhatsAppConfiguraciones
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (entity is null) return null;

        entity.Activo = activo;
        entity.FechaActualizacion = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);

        return await ObtenerConfiguracionPorIdAsync(id, cancellationToken);
    }

    public async Task<WhatsAppConfiguracionDTO?> EstablecerPredeterminadaAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.WhatsAppConfiguraciones
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (entity is null) return null;

        await DesmarcarPredeterminadasAsync(entity.CodigoSistema, id, cancellationToken);
        entity.EsPredeterminado = true;
        entity.Activo = true;
        entity.FechaActualizacion = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);

        return await ObtenerConfiguracionPorIdAsync(id, cancellationToken);
    }

    public async Task<bool> EliminarConfiguracionAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _context.WhatsAppConfiguraciones
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (entity is null) return false;

        var tieneConversaciones = await _context.WhatsAppConversaciones
            .AnyAsync(c => c.WhatsAppConfiguracionId == id, cancellationToken);

        if (tieneConversaciones)
        {
            throw new InvalidOperationException(
                "No se puede eliminar esta configuración porque tiene conversaciones asociadas. Desactívela para conservar el historial.");
        }

        _context.WhatsAppConfiguraciones.Remove(entity);
        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<ResultadoPruebaConfiguracionDTO> ProbarConfiguracionAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        var cfg = await _context.WhatsAppConfiguraciones
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (cfg is null)
        {
            throw new KeyNotFoundException($"Configuración WhatsApp con ID {id} no encontrada.");
        }

        if (cfg.Proveedor.Equals("MetaCloud", StringComparison.OrdinalIgnoreCase))
        {
            if (string.IsNullOrWhiteSpace(cfg.PhoneNumberId) || string.IsNullOrWhiteSpace(cfg.AccessToken))
            {
                return new ResultadoPruebaConfiguracionDTO
                {
                    Exitoso = false,
                    Proveedor = cfg.Proveedor,
                    Mensaje = "Faltan PhoneNumberId o AccessToken para probar la conexión con Meta Cloud API."
                };
            }

            try
            {
                var baseUrl = string.IsNullOrWhiteSpace(cfg.ApiBaseUrl) ? DefaultMetaBaseUrl : cfg.ApiBaseUrl.TrimEnd('/');
                var url = $"{baseUrl}/{cfg.PhoneNumberId}?fields=display_phone_number,verified_name,quality_rating";

                using var req = new HttpRequestMessage(HttpMethod.Get, url);
                req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", cfg.AccessToken);

                using var res = await SharedHttpClient.SendAsync(req, cancellationToken);
                var body = await res.Content.ReadAsStringAsync(cancellationToken);

                if (res.IsSuccessStatusCode)
                {
                    return new ResultadoPruebaConfiguracionDTO
                    {
                        Exitoso = true,
                        Proveedor = cfg.Proveedor,
                        Mensaje = "Conexión exitosa con Meta WhatsApp Cloud API.",
                        Detalle = body
                    };
                }

                return new ResultadoPruebaConfiguracionDTO
                {
                    Exitoso = false,
                    Proveedor = cfg.Proveedor,
                    Mensaje = $"Meta respondió con HTTP {(int)res.StatusCode}.",
                    Detalle = ExtraerErrorProveedor(body)
                };
            }
            catch (Exception ex)
            {
                return new ResultadoPruebaConfiguracionDTO
                {
                    Exitoso = false,
                    Proveedor = cfg.Proveedor,
                    Mensaje = "No se pudo conectar con Meta Cloud API.",
                    Detalle = ex.Message
                };
            }
        }

        if (cfg.Proveedor.Equals("Evolution", StringComparison.OrdinalIgnoreCase))
        {
            if (string.IsNullOrWhiteSpace(cfg.ApiBaseUrl) || string.IsNullOrWhiteSpace(cfg.PhoneNumberId))
            {
                return new ResultadoPruebaConfiguracionDTO
                {
                    Exitoso = false,
                    Proveedor = cfg.Proveedor,
                    Mensaje = "Para Evolution API configure ApiBaseUrl y PhoneNumberId (nombre de instancia)."
                };
            }

            try
            {
                var url = $"{cfg.ApiBaseUrl.TrimEnd('/')}/instance/connectionState/{Uri.EscapeDataString(cfg.PhoneNumberId)}";
                using var req = new HttpRequestMessage(HttpMethod.Get, url);
                if (!string.IsNullOrWhiteSpace(cfg.AccessToken))
                {
                    req.Headers.TryAddWithoutValidation("apikey", cfg.AccessToken);
                }

                using var res = await SharedHttpClient.SendAsync(req, cancellationToken);
                var body = await res.Content.ReadAsStringAsync(cancellationToken);

                return new ResultadoPruebaConfiguracionDTO
                {
                    Exitoso = res.IsSuccessStatusCode,
                    Proveedor = cfg.Proveedor,
                    Mensaje = res.IsSuccessStatusCode
                        ? "Instancia Evolution API accesible."
                        : $"Evolution API respondió con HTTP {(int)res.StatusCode}.",
                    Detalle = body
                };
            }
            catch (Exception ex)
            {
                return new ResultadoPruebaConfiguracionDTO
                {
                    Exitoso = false,
                    Proveedor = cfg.Proveedor,
                    Mensaje = "No se pudo conectar con Evolution API.",
                    Detalle = ex.Message
                };
            }
        }

        var tieneUrl = !string.IsNullOrWhiteSpace(cfg.ApiBaseUrl);
        return new ResultadoPruebaConfiguracionDTO
        {
            Exitoso = tieneUrl,
            Proveedor = cfg.Proveedor,
            Mensaje = tieneUrl
                ? "Configuración válida para envío vía endpoint personalizado (sin prueba HTTP automática)."
                : "Configure ApiBaseUrl para habilitar envíos salientes con este proveedor."
        };
    }

    #endregion

    #region Resumen y Conversaciones

    public async Task<WhatsAppResumenDTO> ObtenerResumenAsync(
        int? configuracionId = null,
        string? codigoSistema = null,
        CancellationToken cancellationToken = default)
    {
        var cfgQuery = _context.WhatsAppConfiguraciones.AsNoTracking().AsQueryable();
        var convQuery = _context.WhatsAppConversaciones.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(codigoSistema))
        {
            var codigo = NormalizarCodigoSistema(codigoSistema);
            cfgQuery = cfgQuery.Where(c => c.CodigoSistema == codigo);
            convQuery = convQuery.Where(c => c.Configuracion != null && c.Configuracion.CodigoSistema == codigo);
        }

        if (configuracionId.HasValue)
        {
            convQuery = convQuery.Where(c => c.WhatsAppConfiguracionId == configuracionId.Value);
        }

        return new WhatsAppResumenDTO
        {
            TotalConfiguraciones = await cfgQuery.CountAsync(cancellationToken),
            ConfiguracionesActivas = await cfgQuery.CountAsync(c => c.Activo, cancellationToken),
            TotalConversaciones = await convQuery.CountAsync(cancellationToken),
            ConversacionesAbiertas = await convQuery.CountAsync(c => c.Estado == "abierto", cancellationToken),
            TotalMensajesNoLeidos = await convQuery.SumAsync(c => (int?)c.MensajesNoLeidos, cancellationToken) ?? 0
        };
    }

    public async Task<PageResponse<WhatsAppConversacionDTO>> ObtenerConversacionesAsync(
        ConversacionFiltroDTO filtro,
        CancellationToken cancellationToken = default)
    {
        var pageNumber = Math.Max(1, filtro.PageNumber);
        var pageSize = Math.Clamp(filtro.PageSize, 1, 100);

        var query = _context.WhatsAppConversaciones
            .AsNoTracking()
            .Include(c => c.Configuracion)
            .Include(c => c.Paciente)
            .AsQueryable();

        if (filtro.ConfiguracionId.HasValue)
        {
            query = query.Where(c => c.WhatsAppConfiguracionId == filtro.ConfiguracionId.Value);
        }

        if (!string.IsNullOrWhiteSpace(filtro.CodigoSistema))
        {
            var codigo = NormalizarCodigoSistema(filtro.CodigoSistema);
            query = query.Where(c => c.Configuracion != null && c.Configuracion.CodigoSistema == codigo);
        }

        if (!string.IsNullOrWhiteSpace(filtro.Estado) && !filtro.Estado.Equals("todos", StringComparison.OrdinalIgnoreCase))
        {
            var estado = filtro.Estado.Trim().ToLowerInvariant();
            query = query.Where(c => c.Estado == estado);
        }

        if (filtro.SoloNoLeidos)
        {
            query = query.Where(c => c.MensajesNoLeidos > 0);
        }

        if (!string.IsNullOrWhiteSpace(filtro.Busqueda))
        {
            var term = filtro.Busqueda.Trim().ToLowerInvariant();
            var soloDigitos = NormalizarTelefono(term);

            query = query.Where(c =>
                c.ContactoNombre.ToLower().Contains(term) ||
                c.ContactoTelefono.ToLower().Contains(term) ||
                (soloDigitos.Length >= 3 && c.ContactoTelefono.Contains(soloDigitos)) ||
                c.UltimoMensaje.ToLower().Contains(term) ||
                (c.Paciente != null && (
                    c.Paciente.Nombre.ToLower().Contains(term) ||
                    c.Paciente.Apellido.ToLower().Contains(term))));
        }

        var totalRecords = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(c => c.UltimoMensajeFecha)
            .ThenByDescending(c => c.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new PageResponse<WhatsAppConversacionDTO>
        {
            Data = items.Select(MapearConversacionADto).ToList(),
            TotalRecords = totalRecords,
            PageNumber = pageNumber,
            PageSize = pageSize
        };
    }

    public async Task<WhatsAppConversacionDTO?> ObtenerConversacionPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _context.WhatsAppConversaciones
            .AsNoTracking()
            .Include(c => c.Configuracion)
            .Include(c => c.Paciente)
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        return entity is null ? null : MapearConversacionADto(entity);
    }

    public async Task<WhatsAppConversacionDTO> CrearConversacionAsync(
        CrearConversacionDTO dto,
        string usuario,
        CancellationToken cancellationToken = default)
    {
        var config = await ResolverConfiguracionParaEnvioAsync(dto.ConfiguracionId, dto.CodigoSistema, cancellationToken);
        var telefonoContacto = NormalizarTelefono(dto.ContactoTelefono);

        if (string.IsNullOrWhiteSpace(telefonoContacto))
        {
            throw new ArgumentException("El número de teléfono del contacto no es válido.");
        }

        if (dto.PacienteId.HasValue)
        {
            var existePaciente = await _context.Pacientes.AnyAsync(p => p.Id == dto.PacienteId.Value, cancellationToken);
            if (!existePaciente)
            {
                throw new KeyNotFoundException($"Paciente con ID {dto.PacienteId.Value} no encontrado.");
            }
        }

        var conversacion = await _context.WhatsAppConversaciones
            .FirstOrDefaultAsync(c =>
                c.WhatsAppConfiguracionId == config.Id &&
                c.ContactoTelefono == telefonoContacto, cancellationToken);

        if (conversacion is null)
        {
            var pacienteId = dto.PacienteId ?? await BuscarPacientePorTelefonoAsync(telefonoContacto, cancellationToken);
            var ahora = DateTime.UtcNow;

            conversacion = new WhatsAppConversacion
            {
                WhatsAppConfiguracionId = config.Id,
                PacienteId = pacienteId,
                ContactoTelefono = telefonoContacto,
                ContactoNombre = dto.ContactoNombre?.Trim() ?? string.Empty,
                UltimoMensaje = string.Empty,
                UltimoMensajeFecha = ahora,
                UltimaDireccion = "saliente",
                MensajesNoLeidos = 0,
                Estado = "abierto",
                AsignadoA = string.IsNullOrWhiteSpace(usuario) ? null : usuario,
                FechaCreacion = ahora,
                FechaActualizacion = ahora
            };

            _context.WhatsAppConversaciones.Add(conversacion);
            await _context.SaveChangesAsync(cancellationToken);
        }
        else if (dto.PacienteId.HasValue && conversacion.PacienteId != dto.PacienteId)
        {
            conversacion.PacienteId = dto.PacienteId;
            conversacion.FechaActualizacion = DateTime.UtcNow;
            await _context.SaveChangesAsync(cancellationToken);
        }

        if (!string.IsNullOrWhiteSpace(dto.MensajeInicial))
        {
            await EnviarMensajeAsync(
                conversacion.Id,
                new EnviarMensajeWhatsAppDTO { Contenido = dto.MensajeInicial.Trim(), TipoMensaje = "text" },
                usuario,
                cancellationToken);
        }

        return (await ObtenerConversacionPorIdAsync(conversacion.Id, cancellationToken))!;
    }

    public async Task<WhatsAppConversacionDTO?> ActualizarEstadoConversacionAsync(
        int id,
        ActualizarEstadoConversacionDTO dto,
        CancellationToken cancellationToken = default)
    {
        var estado = dto.Estado.Trim().ToLowerInvariant();
        if (!EstadosConversacionValidos.Contains(estado))
        {
            throw new ArgumentException($"Estado no válido: '{dto.Estado}'. Valores permitidos: abierto, resuelto, archivado.");
        }

        var entity = await _context.WhatsAppConversaciones
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (entity is null) return null;

        entity.Estado = estado;
        if (dto.AsignadoA is not null)
        {
            entity.AsignadoA = string.IsNullOrWhiteSpace(dto.AsignadoA) ? null : dto.AsignadoA.Trim();
        }
        entity.FechaActualizacion = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);
        return await ObtenerConversacionPorIdAsync(id, cancellationToken);
    }

    public async Task<WhatsAppConversacionDTO?> VincularPacienteAsync(
        int id,
        int? pacienteId,
        CancellationToken cancellationToken = default)
    {
        var entity = await _context.WhatsAppConversaciones
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (entity is null) return null;

        if (pacienteId.HasValue)
        {
            var existe = await _context.Pacientes.AnyAsync(p => p.Id == pacienteId.Value, cancellationToken);
            if (!existe)
            {
                throw new KeyNotFoundException($"Paciente con ID {pacienteId.Value} no encontrado.");
            }
        }

        entity.PacienteId = pacienteId;
        entity.FechaActualizacion = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);

        return await ObtenerConversacionPorIdAsync(id, cancellationToken);
    }

    public async Task<bool> MarcarComoLeidaAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _context.WhatsAppConversaciones
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (entity is null) return false;

        if (entity.MensajesNoLeidos != 0)
        {
            entity.MensajesNoLeidos = 0;
            entity.FechaActualizacion = DateTime.UtcNow;
            await _context.SaveChangesAsync(cancellationToken);
        }

        return true;
    }

    #endregion

    #region Mensajes

    public async Task<IReadOnlyList<WhatsAppMensajeDTO>> ObtenerMensajesAsync(
        int conversacionId,
        int limit = 100,
        CancellationToken cancellationToken = default)
    {
        var take = Math.Clamp(limit, 1, 500);

        var mensajes = await _context.WhatsAppMensajes
            .AsNoTracking()
            .Where(m => m.ConversacionId == conversacionId)
            .OrderByDescending(m => m.FechaMensaje)
            .ThenByDescending(m => m.Id)
            .Take(take)
            .ToListAsync(cancellationToken);

        mensajes.Reverse();
        return mensajes.Select(MapearMensajeADto).ToList();
    }

    public async Task<WhatsAppMensajeDTO> EnviarMensajeAsync(
        int conversacionId,
        EnviarMensajeWhatsAppDTO dto,
        string usuario,
        CancellationToken cancellationToken = default)
    {
        var conversacion = await _context.WhatsAppConversaciones
            .Include(c => c.Configuracion)
            .FirstOrDefaultAsync(c => c.Id == conversacionId, cancellationToken)
            ?? throw new KeyNotFoundException($"Conversación con ID {conversacionId} no encontrada.");

        var config = conversacion.Configuracion
            ?? throw new InvalidOperationException("La conversación no tiene una configuración de WhatsApp válida.");

        var contenido = dto.Contenido?.Trim() ?? string.Empty;
        var tipo = string.IsNullOrWhiteSpace(dto.TipoMensaje) ? "text" : dto.TipoMensaje.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(contenido) && string.IsNullOrWhiteSpace(dto.MediaUrl))
        {
            throw new ArgumentException("El mensaje debe tener contenido o un archivo adjunto.");
        }

        var ahora = DateTime.UtcNow;
        var mensaje = new WhatsAppMensaje
        {
            ConversacionId = conversacion.Id,
            Direccion = "saliente",
            TipoMensaje = tipo,
            Contenido = contenido,
            MediaUrl = LimpiarNullable(dto.MediaUrl),
            MediaNombreArchivo = LimpiarNullable(dto.MediaNombreArchivo),
            EstadoEnvio = "pendiente",
            EnviadoPorUsuario = string.IsNullOrWhiteSpace(usuario) ? null : usuario,
            RemitenteNombre = config.NombreCanal,
            FechaMensaje = ahora,
            FechaCreacion = ahora
        };

        if (!config.Activo)
        {
            mensaje.EstadoEnvio = "fallido";
            mensaje.ErrorDetalle = "La línea de WhatsApp está desactivada. Active la configuración o inicie un chat desde el número activo.";
        }
        else
        {
            var envio = await EnviarPorProveedorAsync(config, conversacion.ContactoTelefono, mensaje, cancellationToken);
            mensaje.EstadoEnvio = envio.Exitoso ? "enviado" : "fallido";
            mensaje.ExternalMessageId = envio.ExternalMessageId;
            mensaje.ErrorDetalle = envio.Error;
        }

        _context.WhatsAppMensajes.Add(mensaje);

        conversacion.UltimoMensaje = Truncar(string.IsNullOrWhiteSpace(contenido) ? $"[{tipo}]" : contenido, 1000);
        conversacion.UltimoMensajeFecha = ahora;
        conversacion.UltimaDireccion = "saliente";
        conversacion.FechaActualizacion = ahora;
        if (conversacion.Estado == "archivado")
        {
            conversacion.Estado = "abierto";
        }

        await _context.SaveChangesAsync(cancellationToken);

        return MapearMensajeADto(mensaje);
    }

    #endregion

    #region Webhooks

    public async Task<bool> VerificarWebhookMetaAsync(
        string? codigoSistema,
        string? verifyToken,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(verifyToken)) return false;

        var query = _context.WhatsAppConfiguraciones
            .AsNoTracking()
            .Where(c => c.Activo && c.WebhookVerifyToken != null && c.WebhookVerifyToken != "");

        if (!string.IsNullOrWhiteSpace(codigoSistema))
        {
            var codigo = NormalizarCodigoSistema(codigoSistema);
            query = query.Where(c => c.CodigoSistema == codigo);
        }

        var tokens = await query
            .Select(c => c.WebhookVerifyToken!)
            .ToListAsync(cancellationToken);

        return tokens.Any(t => CompararSeguro(t, verifyToken));
    }

    public async Task<int> ProcesarWebhookMetaAsync(
        string? codigoSistema,
        string rawBody,
        string? signatureHeader,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawBody)) return 0;

        using var doc = JsonDocument.Parse(rawBody);
        var root = doc.RootElement;

        if (!root.TryGetProperty("entry", out var entries) || entries.ValueKind != JsonValueKind.Array)
        {
            return 0;
        }

        var procesados = 0;

        foreach (var entry in entries.EnumerateArray())
        {
            if (!entry.TryGetProperty("changes", out var changes) || changes.ValueKind != JsonValueKind.Array)
                continue;

            foreach (var change in changes.EnumerateArray())
            {
                if (!change.TryGetProperty("value", out var value) || value.ValueKind != JsonValueKind.Object)
                    continue;

                string? phoneNumberId = null;
                string? displayPhone = null;

                if (value.TryGetProperty("metadata", out var metadata) && metadata.ValueKind == JsonValueKind.Object)
                {
                    if (metadata.TryGetProperty("phone_number_id", out var pid))
                        phoneNumberId = pid.GetString();
                    if (metadata.TryGetProperty("display_phone_number", out var dp))
                        displayPhone = dp.GetString();
                }

                var config = await ResolverConfiguracionWebhookAsync(codigoSistema, phoneNumberId, displayPhone, cancellationToken);
                if (config is null)
                {
                    _logger.LogWarning(
                        "Webhook Meta recibido sin configuración coincidente (sistema={Sistema}, phoneNumberId={PhoneId}, numero={Numero}).",
                        codigoSistema, phoneNumberId, displayPhone);
                    continue;
                }

                if (!string.IsNullOrWhiteSpace(config.WebhookSecret) &&
                    !ValidarFirmaMeta(rawBody, signatureHeader, config.WebhookSecret))
                {
                    throw new UnauthorizedAccessException("Firma X-Hub-Signature-256 inválida.");
                }

                // Mapa de nombres de contacto enviados por Meta
                var nombresContactos = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                if (value.TryGetProperty("contacts", out var contacts) && contacts.ValueKind == JsonValueKind.Array)
                {
                    foreach (var contact in contacts.EnumerateArray())
                    {
                        var waId = contact.TryGetProperty("wa_id", out var w) ? NormalizarTelefono(w.GetString()) : string.Empty;
                        var nombre = string.Empty;
                        if (contact.TryGetProperty("profile", out var profile) &&
                            profile.TryGetProperty("name", out var n))
                        {
                            nombre = n.GetString() ?? string.Empty;
                        }
                        if (!string.IsNullOrWhiteSpace(waId) && !string.IsNullOrWhiteSpace(nombre))
                        {
                            nombresContactos[waId] = nombre;
                        }
                    }
                }

                // Procesar mensajes entrantes
                if (value.TryGetProperty("messages", out var messages) && messages.ValueKind == JsonValueKind.Array)
                {
                    foreach (var msg in messages.EnumerateArray())
                    {
                        var from = msg.TryGetProperty("from", out var f) ? NormalizarTelefono(f.GetString()) : string.Empty;
                        if (string.IsNullOrWhiteSpace(from)) continue;

                        var externalId = msg.TryGetProperty("id", out var idProp) ? idProp.GetString() : null;
                        var tipo = msg.TryGetProperty("type", out var tProp) ? (tProp.GetString() ?? "text") : "text";
                        var fecha = ParsearTimestampMeta(msg);
                        var (contenido, mediaMime, mediaNombre) = ExtraerContenidoMeta(msg, tipo);

                        nombresContactos.TryGetValue(from, out var contactoNombre);

                        await RegistrarMensajeAsync(
                            config,
                            from,
                            contactoNombre,
                            externalId,
                            "entrante",
                            tipo,
                            contenido,
                            null,
                            mediaMime,
                            mediaNombre,
                            fecha,
                            msg.GetRawText(),
                            cancellationToken);

                        procesados++;
                    }
                }

                // Procesar actualizaciones de estado de mensajes salientes
                if (value.TryGetProperty("statuses", out var statuses) && statuses.ValueKind == JsonValueKind.Array)
                {
                    foreach (var st in statuses.EnumerateArray())
                    {
                        var externalId = st.TryGetProperty("id", out var idProp) ? idProp.GetString() : null;
                        var statusRaw = st.TryGetProperty("status", out var sProp) ? sProp.GetString() : null;
                        if (string.IsNullOrWhiteSpace(externalId) || string.IsNullOrWhiteSpace(statusRaw)) continue;

                        var mensajeExistente = await _context.WhatsAppMensajes
                            .FirstOrDefaultAsync(m => m.ExternalMessageId == externalId, cancellationToken);

                        if (mensajeExistente is null) continue;

                        mensajeExistente.EstadoEnvio = MapearEstadoMeta(statusRaw);
                        if (st.TryGetProperty("errors", out var errors) &&
                            errors.ValueKind == JsonValueKind.Array &&
                            errors.GetArrayLength() > 0)
                        {
                            var firstError = errors[0];
                            var errTitle = firstError.TryGetProperty("title", out var et) ? et.GetString() : null;
                            var errMsg = firstError.TryGetProperty("message", out var em) ? em.GetString() : null;
                            mensajeExistente.ErrorDetalle = Truncar(errTitle ?? errMsg ?? firstError.GetRawText(), 1000);
                        }

                        procesados++;
                    }

                    await _context.SaveChangesAsync(cancellationToken);
                }
            }
        }

        return procesados;
    }

    public async Task<WhatsAppMensajeDTO> ProcesarWebhookGenericoAsync(
        string codigoSistema,
        string? webhookToken,
        WebhookMensajeEntranteDTO dto,
        CancellationToken cancellationToken = default)
    {
        var config = await ResolverConfiguracionWebhookAsync(
            codigoSistema,
            dto.PhoneNumberId,
            dto.NumeroEmpresa,
            cancellationToken)
            ?? throw new KeyNotFoundException($"No existe una configuración activa para el sistema '{codigoSistema}'.");

        if (string.IsNullOrWhiteSpace(config.WebhookVerifyToken) ||
            string.IsNullOrWhiteSpace(webhookToken) ||
            !CompararSeguro(config.WebhookVerifyToken, webhookToken))
        {
            throw new UnauthorizedAccessException("Token de webhook inválido o no configurado en la base de datos.");
        }

        var telefonoContacto = NormalizarTelefono(dto.ContactoTelefono);
        if (string.IsNullOrWhiteSpace(telefonoContacto))
        {
            throw new ArgumentException("El teléfono de contacto es requerido.");
        }

        var direccion = string.Equals(dto.Direccion, "saliente", StringComparison.OrdinalIgnoreCase)
            ? "saliente"
            : "entrante";

        var mensaje = await RegistrarMensajeAsync(
            config,
            telefonoContacto,
            dto.ContactoNombre,
            dto.ExternalMessageId,
            direccion,
            string.IsNullOrWhiteSpace(dto.TipoMensaje) ? "text" : dto.TipoMensaje.Trim().ToLowerInvariant(),
            dto.Contenido,
            dto.MediaUrl,
            dto.MediaMimeType,
            dto.MediaNombreArchivo,
            dto.FechaMensaje?.ToUniversalTime() ?? DateTime.UtcNow,
            dto.RawPayloadJson,
            cancellationToken);

        return MapearMensajeADto(mensaje);
    }

    #endregion

    #region Helpers Privados

    private async Task<WhatsAppMensaje> RegistrarMensajeAsync(
        WhatsAppConfiguracion config,
        string telefonoContacto,
        string? contactoNombre,
        string? externalMessageId,
        string direccion,
        string tipoMensaje,
        string contenido,
        string? mediaUrl,
        string? mediaMimeType,
        string? mediaNombreArchivo,
        DateTime fechaMensaje,
        string? rawPayloadJson,
        CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(externalMessageId))
        {
            var existente = await _context.WhatsAppMensajes
                .AsNoTracking()
                .FirstOrDefaultAsync(m => m.ExternalMessageId == externalMessageId, cancellationToken);
            if (existente is not null)
            {
                return existente;
            }
        }

        var conversacion = await _context.WhatsAppConversaciones
            .FirstOrDefaultAsync(c =>
                c.WhatsAppConfiguracionId == config.Id &&
                c.ContactoTelefono == telefonoContacto, cancellationToken);

        var ahora = DateTime.UtcNow;

        if (conversacion is null)
        {
            var pacienteId = await BuscarPacientePorTelefonoAsync(telefonoContacto, cancellationToken);
            conversacion = new WhatsAppConversacion
            {
                WhatsAppConfiguracionId = config.Id,
                PacienteId = pacienteId,
                ContactoTelefono = telefonoContacto,
                ContactoNombre = contactoNombre?.Trim() ?? string.Empty,
                UltimoMensaje = Truncar(contenido, 1000),
                UltimoMensajeFecha = fechaMensaje,
                UltimaDireccion = direccion,
                MensajesNoLeidos = direccion == "entrante" ? 1 : 0,
                Estado = "abierto",
                FechaCreacion = ahora,
                FechaActualizacion = ahora
            };
            _context.WhatsAppConversaciones.Add(conversacion);
            await _context.SaveChangesAsync(cancellationToken);
        }
        else
        {
            if (string.IsNullOrWhiteSpace(conversacion.ContactoNombre) && !string.IsNullOrWhiteSpace(contactoNombre))
            {
                conversacion.ContactoNombre = contactoNombre.Trim();
            }

            if (conversacion.PacienteId is null)
            {
                conversacion.PacienteId = await BuscarPacientePorTelefonoAsync(telefonoContacto, cancellationToken);
            }

            if (fechaMensaje >= conversacion.UltimoMensajeFecha)
            {
                conversacion.UltimoMensaje = Truncar(contenido, 1000);
                conversacion.UltimoMensajeFecha = fechaMensaje;
                conversacion.UltimaDireccion = direccion;
            }

            if (direccion == "entrante")
            {
                conversacion.MensajesNoLeidos += 1;
                if (conversacion.Estado == "resuelto" || conversacion.Estado == "archivado")
                {
                    conversacion.Estado = "abierto";
                }
            }

            conversacion.FechaActualizacion = ahora;
        }

        var mensaje = new WhatsAppMensaje
        {
            ConversacionId = conversacion.Id,
            ExternalMessageId = LimpiarNullable(externalMessageId),
            Direccion = direccion,
            TipoMensaje = tipoMensaje,
            Contenido = Truncar(contenido, 4000),
            MediaUrl = LimpiarNullable(mediaUrl),
            MediaMimeType = LimpiarNullable(mediaMimeType),
            MediaNombreArchivo = LimpiarNullable(mediaNombreArchivo),
            EstadoEnvio = direccion == "entrante" ? "recibido" : "enviado",
            RemitenteNombre = direccion == "entrante"
                ? (string.IsNullOrWhiteSpace(contactoNombre) ? telefonoContacto : contactoNombre.Trim())
                : config.NombreCanal,
            RawPayloadJson = rawPayloadJson,
            FechaMensaje = fechaMensaje,
            FechaCreacion = ahora
        };

        _context.WhatsAppMensajes.Add(mensaje);
        await _context.SaveChangesAsync(cancellationToken);

        return mensaje;
    }

    private async Task<(bool Exitoso, string? ExternalMessageId, string? Error)> EnviarPorProveedorAsync(
        WhatsAppConfiguracion config,
        string telefonoDestino,
        WhatsAppMensaje mensaje,
        CancellationToken cancellationToken)
    {
        try
        {
            if (config.Proveedor.Equals("MetaCloud", StringComparison.OrdinalIgnoreCase))
            {
                if (string.IsNullOrWhiteSpace(config.PhoneNumberId) || string.IsNullOrWhiteSpace(config.AccessToken))
                {
                    return (false, null, "Faltan PhoneNumberId o AccessToken en la configuración de esta línea.");
                }

                var baseUrl = string.IsNullOrWhiteSpace(config.ApiBaseUrl) ? DefaultMetaBaseUrl : config.ApiBaseUrl.TrimEnd('/');
                var url = $"{baseUrl}/{config.PhoneNumberId}/messages";

                object payload = mensaje.TipoMensaje switch
                {
                    "image" when !string.IsNullOrWhiteSpace(mensaje.MediaUrl) => new
                    {
                        messaging_product = "whatsapp",
                        to = telefonoDestino,
                        type = "image",
                        image = new { link = mensaje.MediaUrl, caption = mensaje.Contenido }
                    },
                    "document" when !string.IsNullOrWhiteSpace(mensaje.MediaUrl) => new
                    {
                        messaging_product = "whatsapp",
                        to = telefonoDestino,
                        type = "document",
                        document = new
                        {
                            link = mensaje.MediaUrl,
                            caption = mensaje.Contenido,
                            filename = mensaje.MediaNombreArchivo ?? "archivo"
                        }
                    },
                    _ => new
                    {
                        messaging_product = "whatsapp",
                        recipient_type = "individual",
                        to = telefonoDestino,
                        type = "text",
                        text = new { preview_url = false, body = mensaje.Contenido }
                    }
                };

                using var req = new HttpRequestMessage(HttpMethod.Post, url)
                {
                    Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
                };
                req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", config.AccessToken);

                using var res = await SharedHttpClient.SendAsync(req, cancellationToken);
                var body = await res.Content.ReadAsStringAsync(cancellationToken);

                if (res.IsSuccessStatusCode)
                {
                    string? externalId = null;
                    try
                    {
                        using var doc = JsonDocument.Parse(body);
                        if (doc.RootElement.TryGetProperty("messages", out var msgs) &&
                            msgs.ValueKind == JsonValueKind.Array &&
                            msgs.GetArrayLength() > 0 &&
                            msgs[0].TryGetProperty("id", out var idProp))
                        {
                            externalId = idProp.GetString();
                        }
                    }
                    catch { /* Ignorar si la respuesta no trae JSON esperado */ }

                    return (true, externalId, null);
                }

                return (false, null, ExtraerErrorProveedor(body) ?? $"HTTP {(int)res.StatusCode}");
            }

            if (config.Proveedor.Equals("Evolution", StringComparison.OrdinalIgnoreCase))
            {
                if (string.IsNullOrWhiteSpace(config.ApiBaseUrl) || string.IsNullOrWhiteSpace(config.PhoneNumberId))
                {
                    return (false, null, "Faltan ApiBaseUrl o PhoneNumberId (instancia) para Evolution API.");
                }

                var url = $"{config.ApiBaseUrl.TrimEnd('/')}/message/sendText/{Uri.EscapeDataString(config.PhoneNumberId)}";
                var payload = new { number = telefonoDestino, text = mensaje.Contenido };

                using var req = new HttpRequestMessage(HttpMethod.Post, url)
                {
                    Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
                };
                if (!string.IsNullOrWhiteSpace(config.AccessToken))
                {
                    req.Headers.TryAddWithoutValidation("apikey", config.AccessToken);
                }

                using var res = await SharedHttpClient.SendAsync(req, cancellationToken);
                var body = await res.Content.ReadAsStringAsync(cancellationToken);

                if (res.IsSuccessStatusCode)
                {
                    string? externalId = null;
                    try
                    {
                        using var doc = JsonDocument.Parse(body);
                        if (doc.RootElement.TryGetProperty("key", out var keyProp) &&
                            keyProp.TryGetProperty("id", out var idProp))
                        {
                            externalId = idProp.GetString();
                        }
                    }
                    catch { }

                    return (true, externalId, null);
                }

                return (false, null, ExtraerErrorProveedor(body) ?? $"HTTP {(int)res.StatusCode}");
            }

            // Proveedores Custom / Twilio bridge vía webhook HTTP configurable
            if (string.IsNullOrWhiteSpace(config.ApiBaseUrl))
            {
                return (false, null, $"No se ha configurado ApiBaseUrl para el proveedor '{config.Proveedor}'.");
            }

            var customPayload = new
            {
                codigoSistema = config.CodigoSistema,
                numeroEmpresa = config.NumeroTelefono,
                phoneNumberId = config.PhoneNumberId,
                to = telefonoDestino,
                type = mensaje.TipoMensaje,
                text = mensaje.Contenido,
                mediaUrl = mensaje.MediaUrl,
                fileName = mensaje.MediaNombreArchivo
            };

            using var customReq = new HttpRequestMessage(HttpMethod.Post, config.ApiBaseUrl)
            {
                Content = new StringContent(JsonSerializer.Serialize(customPayload), Encoding.UTF8, "application/json")
            };
            if (!string.IsNullOrWhiteSpace(config.AccessToken))
            {
                customReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", config.AccessToken);
            }

            using var customRes = await SharedHttpClient.SendAsync(customReq, cancellationToken);
            var customBody = await customRes.Content.ReadAsStringAsync(cancellationToken);

            if (customRes.IsSuccessStatusCode)
            {
                string? externalId = null;
                try
                {
                    using var doc = JsonDocument.Parse(customBody);
                    if (doc.RootElement.TryGetProperty("id", out var idProp))
                        externalId = idProp.GetString();
                    else if (doc.RootElement.TryGetProperty("externalMessageId", out var extProp))
                        externalId = extProp.GetString();
                }
                catch { }

                return (true, externalId, null);
            }

            return (false, null, ExtraerErrorProveedor(customBody) ?? $"HTTP {(int)customRes.StatusCode}");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error enviando mensaje WhatsApp con proveedor {Proveedor}", config.Proveedor);
            return (false, null, Truncar(ex.Message, 1000));
        }
    }

    private async Task<WhatsAppConfiguracion> ResolverConfiguracionParaEnvioAsync(
        int? configuracionId,
        string? codigoSistema,
        CancellationToken cancellationToken)
    {
        if (configuracionId.HasValue)
        {
            return await _context.WhatsAppConfiguraciones
                .FirstOrDefaultAsync(c => c.Id == configuracionId.Value, cancellationToken)
                ?? throw new KeyNotFoundException($"Configuración WhatsApp con ID {configuracionId.Value} no encontrada.");
        }

        var query = _context.WhatsAppConfiguraciones.Where(c => c.Activo);
        if (!string.IsNullOrWhiteSpace(codigoSistema))
        {
            var codigo = NormalizarCodigoSistema(codigoSistema);
            query = query.Where(c => c.CodigoSistema == codigo);
        }

        return await query
            .OrderByDescending(c => c.EsPredeterminado)
            .ThenBy(c => c.Id)
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new InvalidOperationException("No hay una línea de WhatsApp activa configurada en la base de datos.");
    }

    private async Task<WhatsAppConfiguracion?> ResolverConfiguracionWebhookAsync(
        string? codigoSistema,
        string? phoneNumberId,
        string? numeroEmpresa,
        CancellationToken cancellationToken)
    {
        var query = _context.WhatsAppConfiguraciones.Where(c => c.Activo);
        if (!string.IsNullOrWhiteSpace(codigoSistema))
        {
            var codigo = NormalizarCodigoSistema(codigoSistema);
            query = query.Where(c => c.CodigoSistema == codigo);
        }

        if (!string.IsNullOrWhiteSpace(phoneNumberId))
        {
            var byPhoneId = await query.FirstOrDefaultAsync(c => c.PhoneNumberId == phoneNumberId.Trim(), cancellationToken);
            if (byPhoneId is not null) return byPhoneId;
        }

        if (!string.IsNullOrWhiteSpace(numeroEmpresa))
        {
            var numeroNorm = NormalizarTelefono(numeroEmpresa);
            var byNumber = await query.FirstOrDefaultAsync(c => c.NumeroTelefono == numeroNorm, cancellationToken);
            if (byNumber is not null) return byNumber;
        }

        if (!string.IsNullOrWhiteSpace(codigoSistema))
        {
            return await query
                .OrderByDescending(c => c.EsPredeterminado)
                .ThenBy(c => c.Id)
                .FirstOrDefaultAsync(cancellationToken);
        }

        return null;
    }

    private async Task<int?> BuscarPacientePorTelefonoAsync(string telefonoNormalizado, CancellationToken cancellationToken)
    {
        if (telefonoNormalizado.Length < 7) return null;

        var ultimos = telefonoNormalizado.Length > 8
            ? telefonoNormalizado[^8..]
            : telefonoNormalizado;

        var candidatos = await _context.Pacientes
            .AsNoTracking()
            .Where(p => p.Telefono != "")
            .Select(p => new { p.Id, p.Telefono })
            .ToListAsync(cancellationToken);

        foreach (var p in candidatos)
        {
            var pNorm = NormalizarTelefono(p.Telefono);
            if (string.IsNullOrEmpty(pNorm)) continue;
            if (pNorm == telefonoNormalizado || pNorm.EndsWith(ultimos) || telefonoNormalizado.EndsWith(pNorm.Length > 8 ? pNorm[^8..] : pNorm))
            {
                return p.Id;
            }
        }

        return null;
    }

    private async Task DesmarcarPredeterminadasAsync(string codigoSistema, int? excluirId, CancellationToken cancellationToken)
    {
        var actuales = await _context.WhatsAppConfiguraciones
            .Where(c => c.CodigoSistema == codigoSistema && c.EsPredeterminado && (!excluirId.HasValue || c.Id != excluirId.Value))
            .ToListAsync(cancellationToken);

        foreach (var cfg in actuales)
        {
            cfg.EsPredeterminado = false;
            cfg.FechaActualizacion = DateTime.UtcNow;
        }
    }

    private static (string Contenido, string? MimeType, string? FileName) ExtraerContenidoMeta(JsonElement msg, string tipo)
    {
        if (tipo == "text" && msg.TryGetProperty("text", out var textObj) && textObj.TryGetProperty("body", out var bodyProp))
        {
            return (bodyProp.GetString() ?? string.Empty, null, null);
        }

        if ((tipo is "image" or "video" or "audio" or "document" or "sticker") && msg.TryGetProperty(tipo, out var mediaObj))
        {
            var caption = mediaObj.TryGetProperty("caption", out var cap) ? cap.GetString() : null;
            var mime = mediaObj.TryGetProperty("mime_type", out var m) ? m.GetString() : null;
            var fileName = mediaObj.TryGetProperty("filename", out var fn) ? fn.GetString() : null;
            var fallbackLabel = !string.IsNullOrWhiteSpace(fileName) ? $"[{tipo}] {fileName}" : $"[{tipo}]";
            return (!string.IsNullOrWhiteSpace(caption) ? caption : fallbackLabel, mime, fileName);
        }

        if (tipo == "location" && msg.TryGetProperty("location", out var loc))
        {
            var lat = loc.TryGetProperty("latitude", out var la) ? la.ToString() : string.Empty;
            var lng = loc.TryGetProperty("longitude", out var lo) ? lo.ToString() : string.Empty;
            var name = loc.TryGetProperty("name", out var nm) ? nm.GetString() : null;
            return (string.IsNullOrWhiteSpace(name) ? $"Ubicación: {lat}, {lng}" : $"Ubicación: {name} ({lat}, {lng})", null, null);
        }

        if (tipo == "button" && msg.TryGetProperty("button", out var btn) && btn.TryGetProperty("text", out var bt))
        {
            return (bt.GetString() ?? "[button]", null, null);
        }

        if (tipo == "interactive" && msg.TryGetProperty("interactive", out var inter))
        {
            if (inter.TryGetProperty("button_reply", out var br) && br.TryGetProperty("title", out var brt))
                return (brt.GetString() ?? "[interactive]", null, null);
            if (inter.TryGetProperty("list_reply", out var lr) && lr.TryGetProperty("title", out var lrt))
                return (lrt.GetString() ?? "[interactive]", null, null);
        }

        return ($"[{tipo}]", null, null);
    }

    private static DateTime ParsearTimestampMeta(JsonElement msg)
    {
        if (msg.TryGetProperty("timestamp", out var tsProp))
        {
            var raw = tsProp.GetString();
            if (long.TryParse(raw, out var seconds))
            {
                return DateTimeOffset.FromUnixTimeSeconds(seconds).UtcDateTime;
            }
        }
        return DateTime.UtcNow;
    }

    private static string MapearEstadoMeta(string status) => status.ToLowerInvariant() switch
    {
        "sent" => "enviado",
        "delivered" => "entregado",
        "read" => "leido",
        "failed" => "fallido",
        _ => status.ToLowerInvariant()
    };

    private static bool ValidarFirmaMeta(string rawBody, string? signatureHeader, string secret)
    {
        if (string.IsNullOrWhiteSpace(signatureHeader) || !signatureHeader.StartsWith("sha256=", StringComparison.OrdinalIgnoreCase))
            return false;

        var expectedHex = signatureHeader["sha256=".Length..].Trim();
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(rawBody));
        var actualHex = Convert.ToHexString(hash).ToLowerInvariant();
        return CompararSeguro(actualHex, expectedHex.ToLowerInvariant());
    }

    private static bool CompararSeguro(string a, string b)
    {
        var bytesA = Encoding.UTF8.GetBytes(a);
        var bytesB = Encoding.UTF8.GetBytes(b);
        return CryptographicOperations.FixedTimeEquals(bytesA, bytesB);
    }

    private static void ValidarMetadataJson(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return;
        try
        {
            using var _ = JsonDocument.Parse(json);
        }
        catch (JsonException)
        {
            throw new ArgumentException("MetadataJson debe ser un JSON válido.");
        }
    }

    private static string NormalizarCodigoSistema(string? codigo)
    {
        var limpio = string.IsNullOrWhiteSpace(codigo) ? "CLINICA_DENTAL" : codigo.Trim().ToUpperInvariant().Replace(' ', '_');
        return limpio;
    }

    private static string NormalizarProveedor(string? proveedor)
    {
        var limpio = string.IsNullOrWhiteSpace(proveedor) ? "MetaCloud" : proveedor.Trim();
        var match = ProveedoresValidos.FirstOrDefault(p => p.Equals(limpio, StringComparison.OrdinalIgnoreCase));
        if (match is null)
        {
            throw new ArgumentException($"Proveedor no válido: '{proveedor}'. Valores permitidos: {string.Join(", ", ProveedoresValidos)}.");
        }
        return match;
    }

    private static string NormalizarTelefono(string? telefono)
    {
        if (string.IsNullOrWhiteSpace(telefono)) return string.Empty;
        return new string(telefono.Where(char.IsDigit).ToArray());
    }

    private static string? LimpiarNullable(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string? LimpiarUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return null;
        return url.Trim().TrimEnd('/');
    }

    private static string Truncar(string value, int maxLength)
        => value.Length <= maxLength ? value : value[..maxLength];

    private static string? ExtraerErrorProveedor(string body)
    {
        if (string.IsNullOrWhiteSpace(body)) return null;
        try
        {
            using var doc = JsonDocument.Parse(body);
            if (doc.RootElement.TryGetProperty("error", out var err))
            {
                if (err.ValueKind == JsonValueKind.Object && err.TryGetProperty("message", out var msg))
                    return Truncar(msg.GetString() ?? body, 1000);
                if (err.ValueKind == JsonValueKind.String)
                    return Truncar(err.GetString() ?? body, 1000);
            }
            if (doc.RootElement.TryGetProperty("message", out var topMsg))
                return Truncar(topMsg.GetString() ?? body, 1000);
        }
        catch { }

        return Truncar(body, 1000);
    }

    private static string? EnmascararSecreto(string? valor)
    {
        if (string.IsNullOrWhiteSpace(valor)) return null;
        return valor.Length <= 4 ? "••••" : $"••••{valor[^4..]}";
    }

    private static WhatsAppConfiguracionDTO MapearConfiguracionADto(
        WhatsAppConfiguracion cfg,
        int totalConversaciones,
        int totalNoLeidos)
    {
        return new WhatsAppConfiguracionDTO
        {
            Id = cfg.Id,
            CodigoSistema = cfg.CodigoSistema,
            NombreEmpresa = cfg.NombreEmpresa,
            NombreCanal = cfg.NombreCanal,
            Proveedor = cfg.Proveedor,
            NumeroTelefono = cfg.NumeroTelefono,
            PhoneNumberId = cfg.PhoneNumberId,
            WabaId = cfg.WabaId,
            ApiBaseUrl = cfg.ApiBaseUrl,
            TieneAccessToken = !string.IsNullOrWhiteSpace(cfg.AccessToken),
            AccessTokenEnmascarado = EnmascararSecreto(cfg.AccessToken),
            TieneWebhookVerifyToken = !string.IsNullOrWhiteSpace(cfg.WebhookVerifyToken),
            WebhookVerifyTokenEnmascarado = EnmascararSecreto(cfg.WebhookVerifyToken),
            TieneWebhookSecret = !string.IsNullOrWhiteSpace(cfg.WebhookSecret),
            WebhookSecretEnmascarado = EnmascararSecreto(cfg.WebhookSecret),
            Activo = cfg.Activo,
            EsPredeterminado = cfg.EsPredeterminado,
            MetadataJson = cfg.MetadataJson,
            FechaCreacion = cfg.FechaCreacion,
            FechaActualizacion = cfg.FechaActualizacion,
            UsuarioCreacion = cfg.UsuarioCreacion,
            TotalConversaciones = totalConversaciones,
            TotalNoLeidos = totalNoLeidos,
            WebhookPathMeta = $"/api/WhatsApp/webhook/{cfg.CodigoSistema}",
            WebhookPathInbound = $"/api/WhatsApp/webhook/{cfg.CodigoSistema}/inbound"
        };
    }

    private static WhatsAppConversacionDTO MapearConversacionADto(WhatsAppConversacion entity)
    {
        return new WhatsAppConversacionDTO
        {
            Id = entity.Id,
            WhatsAppConfiguracionId = entity.WhatsAppConfiguracionId,
            CodigoSistema = entity.Configuracion?.CodigoSistema ?? string.Empty,
            NombreCanal = entity.Configuracion?.NombreCanal ?? string.Empty,
            NumeroEmpresa = entity.Configuracion?.NumeroTelefono ?? string.Empty,
            ConfiguracionActiva = entity.Configuracion?.Activo ?? false,
            PacienteId = entity.PacienteId,
            PacienteNombre = entity.Paciente is null
                ? null
                : $"{entity.Paciente.Nombre} {entity.Paciente.Apellido}".Trim(),
            ContactoTelefono = entity.ContactoTelefono,
            ContactoNombre = entity.ContactoNombre,
            UltimoMensaje = entity.UltimoMensaje,
            UltimoMensajeFecha = entity.UltimoMensajeFecha,
            UltimaDireccion = entity.UltimaDireccion,
            MensajesNoLeidos = entity.MensajesNoLeidos,
            Estado = entity.Estado,
            AsignadoA = entity.AsignadoA,
            FechaCreacion = entity.FechaCreacion,
            FechaActualizacion = entity.FechaActualizacion
        };
    }

    private static WhatsAppMensajeDTO MapearMensajeADto(WhatsAppMensaje entity)
    {
        return new WhatsAppMensajeDTO
        {
            Id = entity.Id,
            ConversacionId = entity.ConversacionId,
            ExternalMessageId = entity.ExternalMessageId,
            Direccion = entity.Direccion,
            TipoMensaje = entity.TipoMensaje,
            Contenido = entity.Contenido,
            MediaUrl = entity.MediaUrl,
            MediaMimeType = entity.MediaMimeType,
            MediaNombreArchivo = entity.MediaNombreArchivo,
            EstadoEnvio = entity.EstadoEnvio,
            ErrorDetalle = entity.ErrorDetalle,
            RemitenteNombre = entity.RemitenteNombre,
            EnviadoPorUsuario = entity.EnviadoPorUsuario,
            FechaMensaje = entity.FechaMensaje,
            FechaCreacion = entity.FechaCreacion
        };
    }

    #endregion
}
