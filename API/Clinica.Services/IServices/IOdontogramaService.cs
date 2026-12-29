using Clinica.Core.DTOs.Odontograma;
using Clinica.Core.Models;

namespace Clinica.Services.IServices;

public interface IOdontogramaService : IRepository<Odontograma>
{
    Task<OdontogramaDTO?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<OdontogramaDTO?> ObtenerPorPacienteIdAsync(int pacienteId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<OdontogramaDTO>> ObtenerHistorialPorPacienteAsync(int pacienteId, CancellationToken cancellationToken = default);
    Task<OdontogramaDTO> CrearAsync(GuardarOdontogramaDTO dto, string usuario, CancellationToken cancellationToken = default);
    Task<OdontogramaDTO?> ActualizarAsync(int id, GuardarOdontogramaDTO dto, string usuario, CancellationToken cancellationToken = default);
    Task<OdontogramaDTO?> ActualizarDienteAsync(int odontogramaId, ActualizarDienteDTO dto, string usuario, CancellationToken cancellationToken = default);
}
