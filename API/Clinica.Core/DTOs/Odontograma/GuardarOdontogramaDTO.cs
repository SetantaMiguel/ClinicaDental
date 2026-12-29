using System.ComponentModel.DataAnnotations;

namespace Clinica.Core.DTOs.Odontograma;

public class GuardarOdontogramaDTO
{
    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "Debe seleccionar un paciente válido.")]
    public int PacienteId { get; set; }

    [Required]
    [MaxLength(20)]
    public string TipoDenticion { get; set; } = "adulto";

    [MaxLength(1000)]
    public string Observaciones { get; set; } = string.Empty;

    public List<GuardarOdontogramaDienteDTO> Dientes { get; set; } = [];
}

public class GuardarOdontogramaDienteDTO
{
    [Required]
    [Range(11, 85, ErrorMessage = "El número de pieza dental FDI no es válido.")]
    public int NumeroPieza { get; set; }

    [Required]
    [MaxLength(40)]
    public string EstadoGeneral { get; set; } = "sano";

    [MaxLength(500)]
    public string Observaciones { get; set; } = string.Empty;

    public List<GuardarOdontogramaSuperficieDTO> Superficies { get; set; } = [];
}

public class GuardarOdontogramaSuperficieDTO
{
    [Required]
    [MaxLength(20)]
    public string Superficie { get; set; } = string.Empty;

    [Required]
    [MaxLength(40)]
    public string Estado { get; set; } = "sano";

    [MaxLength(300)]
    public string? Observacion { get; set; }
}

public class ActualizarDienteDTO
{
    [Required]
    [Range(11, 85, ErrorMessage = "El número de pieza dental FDI no es válido.")]
    public int NumeroPieza { get; set; }

    [Required]
    [MaxLength(40)]
    public string EstadoGeneral { get; set; } = "sano";

    [MaxLength(500)]
    public string Observaciones { get; set; } = string.Empty;

    public List<GuardarOdontogramaSuperficieDTO> Superficies { get; set; } = [];
}
