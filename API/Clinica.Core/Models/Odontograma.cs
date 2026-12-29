using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Clinica.Core.Models;

public class Odontograma
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    [Required]
    public int PacienteId { get; set; }

    [ForeignKey(nameof(PacienteId))]
    public virtual Pacientes? Paciente { get; set; }

    public DateTime FechaRegistro { get; set; } = DateTime.UtcNow;

    public DateTime FechaActualizacion { get; set; } = DateTime.UtcNow;

    [Required]
    [MaxLength(20)]
    public string TipoDenticion { get; set; } = "adulto";

    [MaxLength(1000)]
    public string Observaciones { get; set; } = string.Empty;

    [MaxLength(150)]
    public string UsuarioCreacion { get; set; } = string.Empty;

    public virtual ICollection<OdontogramaDiente> Dientes { get; set; } = [];
}
