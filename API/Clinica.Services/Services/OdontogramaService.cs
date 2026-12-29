using Clinica.Core.DTOs.Odontograma;
using Clinica.Core.Models;
using Clinica.Data;
using Clinica.Services.IServices;
using Microsoft.EntityFrameworkCore;

namespace Clinica.Services.Services;

public class OdontogramaService(ClinicaContext context) : Repository<Odontograma>(context), IOdontogramaService
{
    private static readonly HashSet<int> PiezasValidasFdi =
    [
        // Permanentes superiores (18-11, 21-28)
        18, 17, 16, 15, 14, 13, 12, 11,
        21, 22, 23, 24, 25, 26, 27, 28,
        // Permanentes inferiores (48-41, 31-38)
        48, 47, 46, 45, 44, 43, 42, 41,
        31, 32, 33, 34, 35, 36, 37, 38,
        // Temporales/deciduos superiores (55-51, 61-65)
        55, 54, 53, 52, 51,
        61, 62, 63, 64, 65,
        // Temporales/deciduos inferiores (85-81, 71-75)
        85, 84, 83, 82, 81,
        71, 72, 73, 74, 75
    ];

    private static readonly HashSet<string> SuperficiesValidas =
    [
        "vestibular",
        "lingual",
        "mesial",
        "distal",
        "oclusal"
    ];

    private static readonly HashSet<string> TiposDenticionValidos =
    [
        "adulto",
        "pediatrico",
        "mixto"
    ];

    public async Task<OdontogramaDTO?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _context.Odontogramas
            .AsNoTracking()
            .Include(o => o.Paciente)
            .Include(o => o.Dientes)
                .ThenInclude(d => d.Superficies)
            .FirstOrDefaultAsync(o => o.Id == id, cancellationToken);

        return entity is null ? null : MapearADto(entity);
    }

    public async Task<OdontogramaDTO?> ObtenerPorPacienteIdAsync(int pacienteId, CancellationToken cancellationToken = default)
    {
        var entity = await _context.Odontogramas
            .AsNoTracking()
            .Include(o => o.Paciente)
            .Include(o => o.Dientes)
                .ThenInclude(d => d.Superficies)
            .Where(o => o.PacienteId == pacienteId)
            .OrderByDescending(o => o.FechaActualizacion)
            .ThenByDescending(o => o.Id)
            .FirstOrDefaultAsync(cancellationToken);

        return entity is null ? null : MapearADto(entity);
    }

    public async Task<IReadOnlyList<OdontogramaDTO>> ObtenerHistorialPorPacienteAsync(int pacienteId, CancellationToken cancellationToken = default)
    {
        var entities = await _context.Odontogramas
            .AsNoTracking()
            .Include(o => o.Paciente)
            .Include(o => o.Dientes)
                .ThenInclude(d => d.Superficies)
            .Where(o => o.PacienteId == pacienteId)
            .OrderByDescending(o => o.FechaRegistro)
            .ThenByDescending(o => o.Id)
            .ToListAsync(cancellationToken);

        return entities.Select(MapearADto).ToList();
    }

    public async Task<OdontogramaDTO> CrearAsync(GuardarOdontogramaDTO dto, string usuario, CancellationToken cancellationToken = default)
    {
        await ValidarPacienteAsync(dto.PacienteId, cancellationToken);
        var tipoDenticion = NormalizarTipoDenticion(dto.TipoDenticion);
        ValidarDientes(dto.Dientes);

        var ahora = DateTime.UtcNow;
        var entity = new Odontograma
        {
            PacienteId = dto.PacienteId,
            TipoDenticion = tipoDenticion,
            Observaciones = dto.Observaciones?.Trim() ?? string.Empty,
            UsuarioCreacion = usuario,
            FechaRegistro = ahora,
            FechaActualizacion = ahora,
            Dientes = ConstruirDientes(dto.Dientes, ahora)
        };

        _context.Odontogramas.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        return (await ObtenerPorIdAsync(entity.Id, cancellationToken))!;
    }

    public async Task<OdontogramaDTO?> ActualizarAsync(int id, GuardarOdontogramaDTO dto, string usuario, CancellationToken cancellationToken = default)
    {
        var entity = await _context.Odontogramas
            .Include(o => o.Dientes)
                .ThenInclude(d => d.Superficies)
            .FirstOrDefaultAsync(o => o.Id == id, cancellationToken);

        if (entity is null)
        {
            return null;
        }

        if (entity.PacienteId != dto.PacienteId)
        {
            await ValidarPacienteAsync(dto.PacienteId, cancellationToken);
            entity.PacienteId = dto.PacienteId;
        }

        var tipoDenticion = NormalizarTipoDenticion(dto.TipoDenticion);
        ValidarDientes(dto.Dientes);

        var ahora = DateTime.UtcNow;
        entity.TipoDenticion = tipoDenticion;
        entity.Observaciones = dto.Observaciones?.Trim() ?? string.Empty;
        entity.FechaActualizacion = ahora;
        if (string.IsNullOrWhiteSpace(entity.UsuarioCreacion) && !string.IsNullOrWhiteSpace(usuario))
        {
            entity.UsuarioCreacion = usuario;
        }

        // Sincronizar piezas y superficies
        var dientesPorPieza = entity.Dientes.ToDictionary(d => d.NumeroPieza);
        var piezasEntrantes = dto.Dientes.Select(d => d.NumeroPieza).ToHashSet();

        // Eliminar piezas que ya no vienen en el guardado (volverán a estado sano limpio)
        var piezasAEliminar = entity.Dientes
            .Where(d => !piezasEntrantes.Contains(d.NumeroPieza))
            .ToList();

        if (piezasAEliminar.Count > 0)
        {
            _context.OdontogramaDientes.RemoveRange(piezasAEliminar);
        }

        foreach (var dienteDto in dto.Dientes)
        {
            if (dientesPorPieza.TryGetValue(dienteDto.NumeroPieza, out var dienteExistente))
            {
                dienteExistente.EstadoGeneral = NormalizarTexto(dienteDto.EstadoGeneral, "sano");
                dienteExistente.Observaciones = dienteDto.Observaciones?.Trim() ?? string.Empty;
                dienteExistente.FechaModificacion = ahora;

                SincronizarSuperficies(dienteExistente, dienteDto.Superficies, ahora);
            }
            else
            {
                entity.Dientes.Add(ConstruirDiente(dienteDto, ahora));
            }
        }

        await _context.SaveChangesAsync(cancellationToken);

        return await ObtenerPorIdAsync(entity.Id, cancellationToken);
    }

    public async Task<OdontogramaDTO?> ActualizarDienteAsync(int odontogramaId, ActualizarDienteDTO dto, string usuario, CancellationToken cancellationToken = default)
    {
        var entity = await _context.Odontogramas
            .Include(o => o.Dientes)
                .ThenInclude(d => d.Superficies)
            .FirstOrDefaultAsync(o => o.Id == odontogramaId, cancellationToken);

        if (entity is null)
        {
            return null;
        }

        if (!PiezasValidasFdi.Contains(dto.NumeroPieza))
        {
            throw new ArgumentException($"La pieza dental FDI {dto.NumeroPieza} no es válida.");
        }

        ValidarSuperficies(dto.Superficies, dto.NumeroPieza);

        var ahora = DateTime.UtcNow;
        var dienteExistente = entity.Dientes.FirstOrDefault(d => d.NumeroPieza == dto.NumeroPieza);

        if (dienteExistente is null)
        {
            entity.Dientes.Add(new OdontogramaDiente
            {
                NumeroPieza = dto.NumeroPieza,
                EstadoGeneral = NormalizarTexto(dto.EstadoGeneral, "sano"),
                Observaciones = dto.Observaciones?.Trim() ?? string.Empty,
                FechaModificacion = ahora,
                Superficies = ConstruirSuperficies(dto.Superficies, ahora)
            });
        }
        else
        {
            dienteExistente.EstadoGeneral = NormalizarTexto(dto.EstadoGeneral, "sano");
            dienteExistente.Observaciones = dto.Observaciones?.Trim() ?? string.Empty;
            dienteExistente.FechaModificacion = ahora;
            SincronizarSuperficies(dienteExistente, dto.Superficies, ahora);
        }

        entity.FechaActualizacion = ahora;
        await _context.SaveChangesAsync(cancellationToken);

        return await ObtenerPorIdAsync(entity.Id, cancellationToken);
    }

    private async Task ValidarPacienteAsync(int pacienteId, CancellationToken cancellationToken)
    {
        var existe = await _context.Pacientes.AnyAsync(p => p.Id == pacienteId, cancellationToken);
        if (!existe)
        {
            throw new KeyNotFoundException($"Paciente con ID {pacienteId} no encontrado.");
        }
    }

    private static string NormalizarTipoDenticion(string? tipo)
    {
        var valor = string.IsNullOrWhiteSpace(tipo) ? "adulto" : tipo.Trim().ToLowerInvariant();
        if (!TiposDenticionValidos.Contains(valor))
        {
            throw new ArgumentException($"Tipo de dentición no válido: '{tipo}'. Valores permitidos: adulto, pediatrico, mixto.");
        }
        return valor;
    }

    private static void ValidarDientes(List<GuardarOdontogramaDienteDTO> dientes)
    {
        var duplicados = dientes
            .GroupBy(d => d.NumeroPieza)
            .Where(g => g.Count() > 1)
            .Select(g => g.Key)
            .ToList();

        if (duplicados.Count > 0)
        {
            throw new ArgumentException($"Se encontraron piezas dentales duplicadas: {string.Join(", ", duplicados)}.");
        }

        foreach (var diente in dientes)
        {
            if (!PiezasValidasFdi.Contains(diente.NumeroPieza))
            {
                throw new ArgumentException($"La pieza dental FDI {diente.NumeroPieza} no es válida.");
            }

            ValidarSuperficies(diente.Superficies, diente.NumeroPieza);
        }
    }

    private static void ValidarSuperficies(List<GuardarOdontogramaSuperficieDTO> superficies, int numeroPieza)
    {
        var vistas = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var sup in superficies)
        {
            var nombre = sup.Superficie?.Trim().ToLowerInvariant() ?? string.Empty;
            if (!SuperficiesValidas.Contains(nombre))
            {
                throw new ArgumentException($"La superficie '{sup.Superficie}' en la pieza {numeroPieza} no es válida.");
            }

            if (!vistas.Add(nombre))
            {
                throw new ArgumentException($"La superficie '{nombre}' está duplicada en la pieza {numeroPieza}.");
            }
        }
    }

    private static List<OdontogramaDiente> ConstruirDientes(List<GuardarOdontogramaDienteDTO> dtos, DateTime ahora)
    {
        return dtos.Select(d => ConstruirDiente(d, ahora)).ToList();
    }

    private static OdontogramaDiente ConstruirDiente(GuardarOdontogramaDienteDTO dto, DateTime ahora)
    {
        return new OdontogramaDiente
        {
            NumeroPieza = dto.NumeroPieza,
            EstadoGeneral = NormalizarTexto(dto.EstadoGeneral, "sano"),
            Observaciones = dto.Observaciones?.Trim() ?? string.Empty,
            FechaModificacion = ahora,
            Superficies = ConstruirSuperficies(dto.Superficies, ahora)
        };
    }

    private static List<OdontogramaSuperficie> ConstruirSuperficies(List<GuardarOdontogramaSuperficieDTO> dtos, DateTime ahora)
    {
        return dtos
            .Where(s => !string.IsNullOrWhiteSpace(s.Estado) && !s.Estado.Trim().Equals("sano", StringComparison.OrdinalIgnoreCase))
            .Select(s => new OdontogramaSuperficie
            {
                Superficie = s.Superficie.Trim().ToLowerInvariant(),
                Estado = NormalizarTexto(s.Estado, "sano"),
                Observacion = string.IsNullOrWhiteSpace(s.Observacion) ? null : s.Observacion.Trim(),
                FechaModificacion = ahora
            })
            .ToList();
    }

    private void SincronizarSuperficies(OdontogramaDiente dienteExistente, List<GuardarOdontogramaSuperficieDTO> superficiesDto, DateTime ahora)
    {
        var relevantes = superficiesDto
            .Where(s => !string.IsNullOrWhiteSpace(s.Estado) && !s.Estado.Trim().Equals("sano", StringComparison.OrdinalIgnoreCase))
            .ToDictionary(s => s.Superficie.Trim().ToLowerInvariant());

        var superficiesAEliminar = dienteExistente.Superficies
            .Where(s => !relevantes.ContainsKey(s.Superficie.ToLowerInvariant()))
            .ToList();

        if (superficiesAEliminar.Count > 0)
        {
            _context.OdontogramaSuperficies.RemoveRange(superficiesAEliminar);
        }

        var existentesPorNombre = dienteExistente.Superficies.ToDictionary(s => s.Superficie.ToLowerInvariant());
        foreach (var (nombre, supDto) in relevantes)
        {
            if (existentesPorNombre.TryGetValue(nombre, out var supExistente))
            {
                supExistente.Estado = NormalizarTexto(supDto.Estado, "sano");
                supExistente.Observacion = string.IsNullOrWhiteSpace(supDto.Observacion) ? null : supDto.Observacion.Trim();
                supExistente.FechaModificacion = ahora;
            }
            else
            {
                dienteExistente.Superficies.Add(new OdontogramaSuperficie
                {
                    Superficie = nombre,
                    Estado = NormalizarTexto(supDto.Estado, "sano"),
                    Observacion = string.IsNullOrWhiteSpace(supDto.Observacion) ? null : supDto.Observacion.Trim(),
                    FechaModificacion = ahora
                });
            }
        }
    }

    private static string NormalizarTexto(string? valor, string fallback)
    {
        return string.IsNullOrWhiteSpace(valor) ? fallback : valor.Trim().ToLowerInvariant();
    }

    private static OdontogramaDTO MapearADto(Odontograma entity)
    {
        return new OdontogramaDTO
        {
            Id = entity.Id,
            PacienteId = entity.PacienteId,
            PacienteNombre = entity.Paciente is null
                ? string.Empty
                : $"{entity.Paciente.Nombre} {entity.Paciente.Apellido}".Trim(),
            FechaRegistro = entity.FechaRegistro,
            FechaActualizacion = entity.FechaActualizacion,
            TipoDenticion = entity.TipoDenticion,
            Observaciones = entity.Observaciones,
            UsuarioCreacion = entity.UsuarioCreacion,
            Dientes = entity.Dientes
                .OrderBy(d => d.NumeroPieza)
                .Select(d => new OdontogramaDienteDTO
                {
                    Id = d.Id,
                    NumeroPieza = d.NumeroPieza,
                    EstadoGeneral = d.EstadoGeneral,
                    Observaciones = d.Observaciones,
                    FechaModificacion = d.FechaModificacion,
                    Superficies = d.Superficies
                        .OrderBy(s => s.Superficie)
                        .Select(s => new OdontogramaSuperficieDTO
                        {
                            Id = s.Id,
                            Superficie = s.Superficie,
                            Estado = s.Estado,
                            Observacion = s.Observacion,
                            FechaModificacion = s.FechaModificacion
                        })
                        .ToList()
                })
                .ToList()
        };
    }
}
