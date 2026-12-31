using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Clinica.Core.Models.WhatsApp;

public class WhatsAppConversacion
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    public int WhatsAppConfiguracionId { get; set; }

    public virtual WhatsAppConfiguracion? Configuracion { get; set; }

    public int? PacienteId { get; set; }

    public virtual Pacientes? Paciente { get; set; }

    [Required]
    [MaxLength(30)]
    public string ContactoTelefono { get; set; } = string.Empty;

    [MaxLength(150)]
    public string ContactoNombre { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string UltimoMensaje { get; set; } = string.Empty;

    public DateTime UltimoMensajeFecha { get; set; } = DateTime.UtcNow;

    [MaxLength(20)]
    public string UltimaDireccion { get; set; } = "entrante";

    public int MensajesNoLeidos { get; set; }

    [Required]
    [MaxLength(20)]
    public string Estado { get; set; } = "abierto";

    [MaxLength(150)]
    public string? AsignadoA { get; set; }

    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

    public DateTime FechaActualizacion { get; set; } = DateTime.UtcNow;

    public virtual ICollection<WhatsAppMensaje> Mensajes { get; set; } = [];
}
