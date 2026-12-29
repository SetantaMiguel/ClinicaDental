namespace Clinica.Core.DTOs.Odontograma;

public class OdontogramaDTO
{
    public int Id { get; set; }
    public int PacienteId { get; set; }
    public string PacienteNombre { get; set; } = string.Empty;
    public DateTime FechaRegistro { get; set; }
    public DateTime FechaActualizacion { get; set; }
    public string TipoDenticion { get; set; } = "adulto";
    public string Observaciones { get; set; } = string.Empty;
    public string UsuarioCreacion { get; set; } = string.Empty;
    public List<OdontogramaDienteDTO> Dientes { get; set; } = [];
}

public class OdontogramaDienteDTO
{
    public int Id { get; set; }
    public int NumeroPieza { get; set; }
    public string EstadoGeneral { get; set; } = "sano";
    public string Observaciones { get; set; } = string.Empty;
    public DateTime FechaModificacion { get; set; }
    public List<OdontogramaSuperficieDTO> Superficies { get; set; } = [];
}

public class OdontogramaSuperficieDTO
{
    public int Id { get; set; }
    public string Superficie { get; set; } = string.Empty;
    public string Estado { get; set; } = "sano";
    public string? Observacion { get; set; }
    public DateTime FechaModificacion { get; set; }
}
