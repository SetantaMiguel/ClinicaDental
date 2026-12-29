using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Clinica.Core.Models;

public class OdontogramaSuperficie
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    [Required]
    public int OdontogramaDienteId { get; set; }

    [ForeignKey(nameof(OdontogramaDienteId))]
    public virtual OdontogramaDiente? Diente { get; set; }

    [Required]
    [MaxLength(20)]
    public string Superficie { get; set; } = string.Empty;

    [Required]
    [MaxLength(40)]
    public string Estado { get; set; } = "sano";

    [MaxLength(300)]
    public string? Observacion { get; set; }

    public DateTime FechaModificacion { get; set; } = DateTime.UtcNow;
}
