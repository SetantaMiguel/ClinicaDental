import type { EstadoDental, OdontogramaDienteDTO, SuperficieDental } from '../../types/Odontograma';
import { ESTADOS_MAP, getNombreSuperficie, type PiezaDentalInfo } from './odontogramaConfig';

interface DienteSVGProps {
  pieza: PiezaDentalInfo;
  estado?: OdontogramaDienteDTO;
  selected: boolean;
  onSelectTooth: (numero: number) => void;
  onSurfaceClick: (numero: number, superficie: SuperficieDental) => void;
  readOnly?: boolean;
}

/**
 * Mapea las 4 caras laterales visuales (arriba, abajo, izquierda, derecha)
 * a las superficies anatómicas reales según arcada y lado del cuadrante:
 * - Arcada superior: arriba = vestibular, abajo = palatino (lingual)
 * - Arcada inferior: arriba = lingual, abajo = vestibular
 * - Lado derecho del paciente (izq. en pantalla, cuadrantes 1, 4, 5, 8): derecha = mesial, izquierda = distal
 * - Lado izquierdo del paciente (der. en pantalla, cuadrantes 2, 3, 6, 7): izquierda = mesial, derecha = distal
 */
function getSurfaceOrientation(pieza: PiezaDentalInfo): {
  top: SuperficieDental;
  bottom: SuperficieDental;
  left: SuperficieDental;
  right: SuperficieDental;
  center: SuperficieDental;
} {
  const isUpper = pieza.arcada === 'superior';
  const isRightSide = pieza.lado === 'derecho';

  return {
    top: isUpper ? 'vestibular' : 'lingual',
    bottom: isUpper ? 'lingual' : 'vestibular',
    left: isRightSide ? 'distal' : 'mesial',
    right: isRightSide ? 'mesial' : 'distal',
    center: 'oclusal',
  };
}

function getRootPath(pieza: PiezaDentalInfo): string {
  const isUpper = pieza.arcada === 'superior';
  if (isUpper) {
    if (pieza.tipo === 'molar') {
      return 'M11,26 L9,7 Q12,3 15,8 L18,18 L20,7 Q22,2 25,7 L28,18 L30,8 Q33,3 35,7 L33,26 Z';
    }
    if (pieza.tipo === 'premolar') {
      return 'M14,26 L13,8 Q17,3 20,10 L22,16 L24,10 Q27,3 31,8 L30,26 Z';
    }
    if (pieza.tipo === 'canino') {
      return 'M15,26 L18,6 Q22,1 26,6 L29,26 Z';
    }
    return 'M16,26 L17,9 Q22,3 27,9 L28,26 Z';
  }

  // Inferior: raíz hacia abajo
  if (pieza.tipo === 'molar') {
    return 'M11,0 L9,18 Q13,24 17,17 L22,8 L27,17 Q31,24 35,18 L33,0 Z';
  }
  if (pieza.tipo === 'premolar') {
    return 'M14,0 L16,17 Q22,24 28,17 L30,0 Z';
  }
  if (pieza.tipo === 'canino') {
    return 'M15,0 L18,19 Q22,25 26,19 L29,0 Z';
  }
  return 'M16,0 L18,17 Q22,22 26,17 L28,0 Z';
}

export default function DienteSVG({
  pieza,
  estado,
  selected,
  onSelectTooth,
  onSurfaceClick,
  readOnly = false,
}: DienteSVGProps) {
  const orientation = getSurfaceOrientation(pieza);
  const estadoGeneral: EstadoDental = estado?.estadoGeneral ?? 'sano';
  const superficiesMap = new Map<SuperficieDental, EstadoDental>();
  estado?.superficies?.forEach((s) => {
    superficiesMap.set(s.superficie, s.estado);
  });

  const getFillColor = (superficie: SuperficieDental): string => {
    const supEstado = superficiesMap.get(superficie);
    if (supEstado && supEstado !== 'sano') {
      return ESTADOS_MAP[supEstado]?.color ?? '#ffffff';
    }
    if (estadoGeneral === 'caries' || estadoGeneral === 'obturado' || estadoGeneral === 'fractura') {
      return ESTADOS_MAP[estadoGeneral].color;
    }
    return '#ffffff';
  };

  const getSurfaceTitle = (superficie: SuperficieDental): string => {
    const nombreSup = getNombreSuperficie(superficie, pieza.arcada, pieza.tipo);
    const supEstado = superficiesMap.get(superficie) ?? 'sano';
    const estadoLabel = ESTADOS_MAP[supEstado]?.etiqueta ?? supEstado;
    return `Pieza ${pieza.numero} (${pieza.nombre}) · ${nombreSup}: ${estadoLabel}`;
  };

  const isAusente = estadoGeneral === 'ausente';
  const isExtraccion = estadoGeneral === 'extraccion_indicada';
  const isCorona = estadoGeneral === 'corona';
  const isEndodoncia = estadoGeneral === 'endodoncia';
  const isImplante = estadoGeneral === 'implante';
  const isProtesis = estadoGeneral === 'protesis';
  const isFracturaGeneral = estadoGeneral === 'fractura';
  const hasNotes = Boolean(estado?.observaciones?.trim());
  const isUpper = pieza.arcada === 'superior';

  const handleSurfaceClick = (e: React.MouseEvent, superficie: SuperficieDental) => {
    e.stopPropagation();
    onSelectTooth(pieza.numero);
    if (!readOnly) {
      onSurfaceClick(pieza.numero, superficie);
    }
  };

  const generalMeta = ESTADOS_MAP[estadoGeneral];
  const hasFinding =
    estadoGeneral !== 'sano' ||
    (estado?.superficies?.some((s) => s.estado !== 'sano') ?? false);

  const rootSvg = (
    <svg
      viewBox="0 0 44 26"
      className={`w-10 ${pieza.temporal ? 'h-5' : 'h-6'} overflow-visible transition-opacity ${
        isAusente ? 'opacity-25' : 'opacity-100'
      }`}
      aria-hidden="true"
    >
      {isImplante ? (
        <g stroke="#0284c7" strokeWidth="1.6" fill="#e0f2fe">
          <rect x="16" y={isUpper ? '4' : '1'} width="12" height="20" rx="2" />
          <line x1="15" y1={isUpper ? '9' : '6'} x2="29" y2={isUpper ? '9' : '6'} />
          <line x1="15" y1={isUpper ? '14' : '11'} x2="29" y2={isUpper ? '14' : '11'} />
          <line x1="15" y1={isUpper ? '19' : '16'} x2="29" y2={isUpper ? '19' : '16'} />
        </g>
      ) : (
        <path
          d={getRootPath(pieza)}
          fill={isCorona ? '#fef3c7' : '#f1f5f9'}
          stroke={isCorona ? '#d97706' : '#94a3b8'}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}

      {isEndodoncia && (
        <g stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round">
          {pieza.tipo === 'molar' ? (
            <>
              <line x1="14" y1={isUpper ? '24' : '2'} x2="12" y2={isUpper ? '7' : '18'} />
              <line x1="22" y1={isUpper ? '24' : '2'} x2="22" y2={isUpper ? '6' : '19'} />
              <line x1="30" y1={isUpper ? '24' : '2'} x2="32" y2={isUpper ? '7' : '18'} />
            </>
          ) : (
            <line x1="22" y1={isUpper ? '24' : '2'} x2="22" y2={isUpper ? '6' : '19'} />
          )}
        </g>
      )}
    </svg>
  );

  const crownSvg = (
    <svg
      viewBox="0 0 44 44"
      className={`${pieza.temporal ? 'w-9 h-9' : 'w-10 h-10'} overflow-visible`}
      role="img"
      aria-label={`Pieza dental ${pieza.numero} - ${pieza.nombre}`}
    >
      {/* Fondo / marco de corona */}
      <rect
        x="2"
        y="2"
        width="40"
        height="40"
        rx={pieza.temporal ? 9 : 6}
        fill="#f8fafc"
        stroke={isCorona ? '#d97706' : selected ? '#2563eb' : '#cbd5e1'}
        strokeWidth={isCorona ? 3 : selected ? 2.2 : 1.2}
      />

      {/* 5 superficies anatómicas interactivas */}
      <g className={isAusente ? 'opacity-30' : 'opacity-100'}>
        {/* Superior visual (vestibular en sup / lingual en inf) */}
        <polygon
          points="3,3 41,3 31,13 13,13"
          fill={getFillColor(orientation.top)}
          stroke="#64748b"
          strokeWidth="1"
          className={!readOnly ? 'cursor-pointer transition hover:brightness-90' : ''}
          onClick={(e) => handleSurfaceClick(e, orientation.top)}
        >
          <title>{getSurfaceTitle(orientation.top)}</title>
        </polygon>

        {/* Derecha visual */}
        <polygon
          points="41,3 41,41 31,31 31,13"
          fill={getFillColor(orientation.right)}
          stroke="#64748b"
          strokeWidth="1"
          className={!readOnly ? 'cursor-pointer transition hover:brightness-90' : ''}
          onClick={(e) => handleSurfaceClick(e, orientation.right)}
        >
          <title>{getSurfaceTitle(orientation.right)}</title>
        </polygon>

        {/* Inferior visual */}
        <polygon
          points="41,41 3,41 13,31 31,31"
          fill={getFillColor(orientation.bottom)}
          stroke="#64748b"
          strokeWidth="1"
          className={!readOnly ? 'cursor-pointer transition hover:brightness-90' : ''}
          onClick={(e) => handleSurfaceClick(e, orientation.bottom)}
        >
          <title>{getSurfaceTitle(orientation.bottom)}</title>
        </polygon>

        {/* Izquierda visual */}
        <polygon
          points="3,41 3,3 13,13 13,31"
          fill={getFillColor(orientation.left)}
          stroke="#64748b"
          strokeWidth="1"
          className={!readOnly ? 'cursor-pointer transition hover:brightness-90' : ''}
          onClick={(e) => handleSurfaceClick(e, orientation.left)}
        >
          <title>{getSurfaceTitle(orientation.left)}</title>
        </polygon>

        {/* Centro (Oclusal / Incisal) */}
        <rect
          x="13"
          y="13"
          width="18"
          height="18"
          rx="2"
          fill={getFillColor(orientation.center)}
          stroke="#64748b"
          strokeWidth="1"
          className={!readOnly ? 'cursor-pointer transition hover:brightness-90' : ''}
          onClick={(e) => handleSurfaceClick(e, orientation.center)}
        >
          <title>{getSurfaceTitle(orientation.center)}</title>
        </rect>
      </g>

      {/* Marca visual de sellante si aplica en oclusal */}
      {superficiesMap.get('oclusal') === 'sellante' && (
        <circle cx="22" cy="22" r="3" fill="#ffffff" pointerEvents="none" />
      )}

      {/* Indicadores de estado general de pieza completa */}
      {isAusente && (
        <g stroke="#334155" strokeWidth="3.2" strokeLinecap="round" pointerEvents="none">
          <line x1="6" y1="6" x2="38" y2="38" />
          <line x1="38" y1="6" x2="6" y2="38" />
        </g>
      )}

      {isExtraccion && (
        <g stroke="#be123c" strokeWidth="2.8" strokeLinecap="round" strokeDasharray="4 2" pointerEvents="none">
          <line x1="5" y1="5" x2="39" y2="39" />
          <line x1="39" y1="5" x2="5" y2="39" />
        </g>
      )}

      {isCorona && (
        <circle
          cx="22"
          cy="22"
          r="19"
          fill="none"
          stroke="#d97706"
          strokeWidth="2.4"
          pointerEvents="none"
        />
      )}

      {isProtesis && (
        <g pointerEvents="none">
          <rect x="2" y="18" width="40" height="8" rx="2" fill="#9333ea" fillOpacity="0.25" stroke="#9333ea" strokeWidth="1.5" />
          <line x1="0" y1="22" x2="44" y2="22" stroke="#9333ea" strokeWidth="2.2" />
        </g>
      )}

      {isFracturaGeneral && (
        <polyline
          points="14,6 24,18 18,23 30,38"
          fill="none"
          stroke="#9a3412"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
      )}

      {/* Punto indicador de notas */}
      {hasNotes && (
        <circle cx="38" cy="6" r="3.5" fill="#0ea5e9" stroke="#ffffff" strokeWidth="1" pointerEvents="none" />
      )}
    </svg>
  );

  const badge = (
    <div className="flex items-center gap-0.5 leading-none">
      <span
        className={`text-[11px] font-bold tabular-nums px-1 py-0.5 rounded transition-colors ${
          selected
            ? 'bg-blue-600 text-white'
            : hasFinding
            ? 'bg-slate-800 text-white'
            : 'text-slate-600'
        }`}
      >
        {pieza.numero}
      </span>
      {estadoGeneral !== 'sano' && (
        <span
          className={`text-[9px] font-bold px-1 rounded ${generalMeta.bgClass} ${generalMeta.textClass} border ${generalMeta.borderClass}`}
          title={generalMeta.etiqueta}
        >
          {generalMeta.sigla}
        </span>
      )}
    </div>
  );

  return (
    <div
      onClick={() => onSelectTooth(pieza.numero)}
      title={`Pieza ${pieza.numero}: ${pieza.nombre}`}
      className={`group flex flex-col items-center gap-1 rounded-lg px-0.5 py-1.5 transition-all select-none cursor-pointer ${
        selected
          ? 'bg-blue-50 ring-2 ring-blue-500 shadow-sm'
          : 'hover:bg-slate-100/80'
      }`}
    >
      {isUpper ? (
        <>
          {badge}
          {rootSvg}
          {crownSvg}
        </>
      ) : (
        <>
          {crownSvg}
          {rootSvg}
          {badge}
        </>
      )}
    </div>
  );
}
