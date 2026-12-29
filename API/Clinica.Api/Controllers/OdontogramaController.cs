using Clinica.Core.DTOs.Odontograma;
using Clinica.Services.IServices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinica.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class OdontogramaController(IOdontogramaService odontogramaService) : ControllerBase
{
    private readonly IOdontogramaService _odontogramaService = odontogramaService;

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OdontogramaDTO>> GetById(int id, CancellationToken cancellationToken)
    {
        var odontograma = await _odontogramaService.ObtenerPorIdAsync(id, cancellationToken);
        if (odontograma is null)
        {
            return NotFound(new { message = $"Odontograma con ID {id} no encontrado." });
        }

        return Ok(odontograma);
    }

    [HttpGet("paciente/{pacienteId:int}")]
    public async Task<ActionResult<OdontogramaDTO>> GetByPaciente(int pacienteId, CancellationToken cancellationToken)
    {
        var odontograma = await _odontogramaService.ObtenerPorPacienteIdAsync(pacienteId, cancellationToken);
        if (odontograma is null)
        {
            return NotFound(new { message = $"El paciente {pacienteId} aún no tiene un odontograma registrado." });
        }

        return Ok(odontograma);
    }

    [HttpGet("paciente/{pacienteId:int}/historial")]
    public async Task<ActionResult<IReadOnlyList<OdontogramaDTO>>> GetHistorialByPaciente(int pacienteId, CancellationToken cancellationToken)
    {
        var historial = await _odontogramaService.ObtenerHistorialPorPacienteAsync(pacienteId, cancellationToken);
        return Ok(historial);
    }

    [HttpPost]
    public async Task<ActionResult<OdontogramaDTO>> Create([FromBody] GuardarOdontogramaDTO dto, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var usuario = User?.Identity?.Name ?? string.Empty;
            var creado = await _odontogramaService.CrearAsync(dto, usuario, cancellationToken);
            return CreatedAtAction(nameof(GetById), new { id = creado.Id }, creado);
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

    [HttpPut("{id:int}")]
    public async Task<ActionResult<OdontogramaDTO>> Update(int id, [FromBody] GuardarOdontogramaDTO dto, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var usuario = User?.Identity?.Name ?? string.Empty;
            var actualizado = await _odontogramaService.ActualizarAsync(id, dto, usuario, cancellationToken);
            if (actualizado is null)
            {
                return NotFound(new { message = $"Odontograma con ID {id} no encontrado." });
            }

            return Ok(actualizado);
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

    [HttpPatch("{id:int}/diente")]
    public async Task<ActionResult<OdontogramaDTO>> UpdateDiente(int id, [FromBody] ActualizarDienteDTO dto, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var usuario = User?.Identity?.Name ?? string.Empty;
            var actualizado = await _odontogramaService.ActualizarDienteAsync(id, dto, usuario, cancellationToken);
            if (actualizado is null)
            {
                return NotFound(new { message = $"Odontograma con ID {id} no encontrado." });
            }

            return Ok(actualizado);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
