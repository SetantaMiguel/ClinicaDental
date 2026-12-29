using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Clinica.Core.Models;

public class OdontogramaDiente
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    [Required]
    public int OdontogramaId { get; set; }

    [ForeignKey(nameof(OdontogramaId))]
    public virtual Odontograma? Odontograma { get; set; }

    [Required]
    public int NumeroPieza { get; set; }

    [Required]
    [MaxLength(40)]
    public string EstadoGeneral { get; set; } = "sano";

    [MaxLength(500)]
    public string Observaciones { get; set; } = string.Empty;

    public DateTime FechaModificacion { get; set; } = DateTime.UtcNow;

    public virtual ICollection<OdontogramaSuperficie> Superficies { get; set; } = [];
}
