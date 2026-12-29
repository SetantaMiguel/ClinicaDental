import { useMemo, useState } from 'react';
import {
  RotateCcw,
  Trash2,
  MousePointerClick,
  Stethoscope,
  Info,
  Eraser,
} from 'lucide-react';
import type {
  EstadoDental,
  OdontogramaDienteDTO,
  SuperficieDental,
  TipoDenticion,
} from '../../types/Odontograma';
import DienteSVG from './DienteSVG';
import {
  CUADRANTE_1,
  CUADRANTE_2,
  CUADRANTE_3,
  CUADRANTE_4,
  CUADRANTE_5,
  CUADRANTE_6,
  CUADRANTE_7,
  CUADRANTE_8,
  ESTADOS_DENTALES,
  ESTADOS_MAP,
  PIEZAS_MAP,
  SUPERFICIES_INFO,
  getNombreSuperficie,
  type PiezaDentalInfo,
} from './odontogramaConfig';

interface OdontogramaProps {
  dientes: OdontogramaDienteDTO[];
  onChange?: (dientes: OdontogramaDienteDTO[]) => void;
  tipoDenticion?: TipoDenticion;
  onTipoDenticionChange?: (tipo: TipoDenticion) => void;
  readOnly?: boolean;
}

type ModoAplicacion = 'superficie' | 'pieza';

function normalizarDienteVacio(numeroPieza: number): OdontogramaDienteDTO {
  return {
    numeroPieza,
    estadoGeneral: 'sano',
    observaciones: '',
    superficies: [],
  };
}

function esDienteLimpio(diente: OdontogramaDienteDTO): boolean {
  const sinEstadoGeneral = !diente.estadoGeneral || diente.estadoGeneral === 'sano';
  const sinSuperficies = !diente.superficies || diente.superficies.every((s) => s.estado === 'sano');
  const sinObservaciones = !diente.observaciones || diente.observaciones.trim() === '';
  return sinEstadoGeneral && sinSuperficies && sinObservaciones;
}

export default function Odontograma({
  dientes,
  onChange,
  tipoDenticion = 'adulto',
  onTipoDenticionChange,
  readOnly = false,
}: OdontogramaProps) {
  const [estadoActivo, setEstadoActivo] = useState<EstadoDental>('caries');
  const [modoAplicacion, setModoAplicacion] = useState<ModoAplicacion>('superficie');
  const [piezaSeleccionada, setPiezaSeleccionada] = useState<number>(11);

  const dientesMap = useMemo(() => {
    const map = new Map<number, OdontogramaDienteDTO>();
    dientes.forEach((d) => map.set(d.numeroPieza, d));
    return map;
  }, [dientes]);

  const piezaInfo: PiezaDentalInfo | undefined = PIEZAS_MAP[piezaSeleccionada];
  const dienteSeleccionado: OdontogramaDienteDTO =
    dientesMap.get(piezaSeleccionada) ?? normalizarDienteVacio(piezaSeleccionada);

  const actualizarDiente = (
    numeroPieza: number,
    updater: (actual: OdontogramaDienteDTO) => OdontogramaDienteDTO
  ) => {
    if (readOnly || !onChange) return;

    const actual = dientesMap.get(numeroPieza) ?? normalizarDienteVacio(numeroPieza);
    const actualizado = updater({
      ...actual,
      superficies: actual.superficies.map((s) => ({ ...s })),
    });

    const siguienteLista = dientes.filter((d) => d.numeroPieza !== numeroPieza);
    if (!esDienteLimpio(actualizado)) {
      siguienteLista.push({
        ...actualizado,
        superficies: actualizado.superficies.filter((s) => s.estado !== 'sano'),
      });
    }

    siguienteLista.sort((a, b) => a.numeroPieza - b.numeroPieza);
    onChange(siguienteLista);
  };

  const handleSelectEstadoToolbar = (codigo: EstadoDental) => {
    setEstadoActivo(codigo);
    const config = ESTADOS_MAP[codigo];
    if (config.alcance === 'pieza') {
      setModoAplicacion('pieza');
    } else if (config.alcance === 'superficie') {
      setModoAplicacion('superficie');
    }
  };

  const handleSurfaceClick = (numeroPieza: number, superficie: SuperficieDental) => {
    if (readOnly) return;

    const configEstado = ESTADOS_MAP[estadoActivo];
    if (modoAplicacion === 'pieza' || configEstado.alcance === 'pieza') {
      actualizarDiente(numeroPieza, (actual) => {
        const nuevoEstado: EstadoDental =
          actual.estadoGeneral === estadoActivo ? 'sano' : estadoActivo;
        return {
          ...actual,
          estadoGeneral: nuevoEstado,
          superficies:
            nuevoEstado === 'ausente' || nuevoEstado === 'extraccion_indicada'
              ? []
              : actual.superficies,
        };
      });
      return;
    }

    // Modo superficie: alterna el estado en la cara seleccionada
    actualizarDiente(numeroPieza, (actual) => {
      const idx = actual.superficies.findIndex((s) => s.superficie === superficie);
      const estadoPrevio = idx >= 0 ? actual.superficies[idx].estado : 'sano';
      const nuevoEstado: EstadoDental =
        estadoActivo === 'sano' || estadoPrevio === estadoActivo ? 'sano' : estadoActivo;

      const nuevasSuperficies = actual.superficies.filter((s) => s.superficie !== superficie);
      if (nuevoEstado !== 'sano') {
        nuevasSuperficies.push({
          superficie,
          estado: nuevoEstado,
          observacion: idx >= 0 ? actual.superficies[idx].observacion : null,
        });
      }

      return {
        ...actual,
        superficies: nuevasSuperficies,
      };
    });
  };

  const handleSetEstadoGeneralPieza = (numeroPieza: number, estado: EstadoDental) => {
    actualizarDiente(numeroPieza, (actual) => ({
      ...actual,
      estadoGeneral: estado,
      superficies:
        estado === 'ausente' || estado === 'extraccion_indicada' ? [] : actual.superficies,
    }));
  };

  const handleToggleSuperficieInspector = (
    numeroPieza: number,
    superficie: SuperficieDental,
    estado: EstadoDental
  ) => {
    actualizarDiente(numeroPieza, (actual) => {
      const otras = actual.superficies.filter((s) => s.superficie !== superficie);
      if (estado !== 'sano') {
        otras.push({ superficie, estado });
      }
      return { ...actual, superficies: otras };
    });
  };

  const handleObservacionPieza = (numeroPieza: number, observaciones: string) => {
    actualizarDiente(numeroPieza, (actual) => ({
      ...actual,
      observaciones,
    }));
  };

  const handleLimpiarPieza = (numeroPieza: number) => {
    if (readOnly || !onChange) return;
    onChange(dientes.filter((d) => d.numeroPieza !== numeroPieza));
  };

  const handleLimpiarTodo = () => {
    if (readOnly || !onChange) return;
    onChange([]);
  };

  // Estadísticas resumidas en tiempo real
  const resumen = useMemo(() => {
    const conteo: Record<string, number> = {
      conHallazgos: 0,
      caries: 0,
      obturado: 0,
      ausente: 0,
      endodoncia: 0,
      corona: 0,
      implante: 0,
      extraccion_indicada: 0,
      sellante: 0,
      fractura: 0,
      protesis: 0,
    };

    dientes.forEach((d) => {
      const tieneSup = d.superficies.some((s) => s.estado !== 'sano');
      if (d.estadoGeneral !== 'sano' || tieneSup) {
        conteo.conHallazgos += 1;
      }
      if (d.estadoGeneral !== 'sano' && conteo[d.estadoGeneral] !== undefined) {
        conteo[d.estadoGeneral] += 1;
      }
      d.superficies.forEach((s) => {
        if (s.estado !== 'sano' && conteo[s.estado] !== undefined) {
          conteo[s.estado] += 1;
        }
      });
    });

    return conteo;
  }, [dientes]);

  const mostrarAdultos = tipoDenticion === 'adulto' || tipoDenticion === 'mixto';
  const mostrarTemporales = tipoDenticion === 'pediatrico' || tipoDenticion === 'mixto';

  const renderFilaCuadrantes = (
    izq: PiezaDentalInfo[],
    der: PiezaDentalInfo[],
    etiquetaIzq: string,
    etiquetaDer: string,
    temporal = false
  ) => (
    <div className={`w-full ${temporal ? 'my-1' : ''}`}>
      <div className="mb-1 flex items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        <span>{etiquetaIzq}</span>
        <span>{etiquetaDer}</span>
      </div>
      <div className="flex items-stretch justify-center gap-0">
        {/* Lado derecho del paciente (izquierda en pantalla) */}
        <div className="flex items-center justify-end gap-0.5 pr-2">
          {izq.map((pieza) => (
            <DienteSVG
              key={pieza.numero}
              pieza={pieza}
              estado={dientesMap.get(pieza.numero)}
              selected={piezaSeleccionada === pieza.numero}
              onSelectTooth={setPiezaSeleccionada}
              onSurfaceClick={handleSurfaceClick}
              readOnly={readOnly}
            />
          ))}
        </div>

        {/* Línea media */}
        <div className="w-px self-stretch bg-blue-300/80 mx-0.5" />

        {/* Lado izquierdo del paciente (derecha en pantalla) */}
        <div className="flex items-center justify-start gap-0.5 pl-2">
          {der.map((pieza) => (
            <DienteSVG
              key={pieza.numero}
              pieza={pieza}
              estado={dientesMap.get(pieza.numero)}
              selected={piezaSeleccionada === pieza.numero}
              onSelectTooth={setPiezaSeleccionada}
              onSurfaceClick={handleSurfaceClick}
              readOnly={readOnly}
            />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Barra superior: Selector de dentición + modo de aplicación */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Dentición:
          </span>
          {(
            [
              { id: 'adulto', label: 'Adulto (32)' },
              { id: 'pediatrico', label: 'Pediátrico (20)' },
              { id: 'mixto', label: 'Mixto (52)' },
            ] as { id: TipoDenticion; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onTipoDenticionChange?.(opt.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                tipoDenticion === opt.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Aplicar a:
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setModoAplicacion('superficie')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  modoAplicacion === 'superficie'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MousePointerClick className="h-3.5 w-3.5" />
                Superficie
              </button>
              <button
                type="button"
                onClick={() => setModoAplicacion('pieza')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  modoAplicacion === 'pieza'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Stethoscope className="h-3.5 w-3.5" />
                Pieza completa
              </button>
            </div>

            {dientes.length > 0 && (
              <button
                type="button"
                onClick={handleLimpiarTodo}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpiar todo
              </button>
            )}
          </div>
        )}
      </div>

      {/* Paleta de estados clínicos */}
      {!readOnly && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Herramienta / Hallazgo clínico
            </h3>
            <span className="text-xs text-slate-400">
              {ESTADOS_MAP[estadoActivo]?.descripcion}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ESTADOS_DENTALES.map((item) => {
              const isActive = estadoActivo === item.codigo;
              return (
                <button
                  key={item.codigo}
                  type="button"
                  onClick={() => handleSelectEstadoToolbar(item.codigo)}
                  title={item.descripcion}
                  className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    isActive
                      ? 'border-blue-600 bg-blue-50 text-blue-800 ring-2 ring-blue-500/20 shadow-sm'
                      : `${item.borderClass} bg-white ${item.textClass} hover:bg-slate-50`
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-sm border border-slate-400/50 shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{item.etiqueta}</span>
                  <span className="rounded bg-slate-100 px-1 text-[10px] font-bold text-slate-500">
                    {item.sigla}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Contenido principal: Arcadas + Inspector de pieza seleccionada */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
        {/* Mapa Odontograma (todas las piezas FDI) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Arcadas Dentales (Notación FDI)
              </h3>
              <p className="text-xs text-slate-500">
                Haz clic en una cara o pieza para registrar el estado seleccionado.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              <span>Der. paciente</span>
              <span className="text-blue-400">|</span>
              <span>Izq. paciente</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="min-w-[780px] space-y-2">
              {/* SUPERIORES PERMANENTES */}
              {mostrarAdultos &&
                renderFilaCuadrantes(
                  CUADRANTE_1,
                  CUADRANTE_2,
                  'Cuadrante 1 · Sup. Derecho',
                  'Cuadrante 2 · Sup. Izquierdo'
                )}

              {/* SUPERIORES TEMPORALES */}
              {mostrarTemporales &&
                renderFilaCuadrantes(
                  CUADRANTE_5,
                  CUADRANTE_6,
                  'Cuadrante 5 · Temp. Sup. Der.',
                  'Cuadrante 6 · Temp. Sup. Izq.',
                  true
                )}

              {/* Separador oclusal (entre arcada superior e inferior) */}
              <div className="flex items-center gap-3 py-1">
                <div className="h-px flex-1 bg-slate-300" />
                <span className="rounded-full bg-slate-100 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Plano Oclusal
                </span>
                <div className="h-px flex-1 bg-slate-300" />
              </div>

              {/* INFERIORES TEMPORALES */}
              {mostrarTemporales &&
                renderFilaCuadrantes(
                  CUADRANTE_8,
                  CUADRANTE_7,
                  'Cuadrante 8 · Temp. Inf. Der.',
                  'Cuadrante 7 · Temp. Inf. Izq.',
                  true
                )}

              {/* INFERIORES PERMANENTES */}
              {mostrarAdultos &&
                renderFilaCuadrantes(
                  CUADRANTE_4,
                  CUADRANTE_3,
                  'Cuadrante 4 · Inf. Derecho',
                  'Cuadrante 3 · Inf. Izquierdo'
                )}
            </div>
          </div>

          {/* Resumen rápido de conteos */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
              Piezas con hallazgos: {resumen.conHallazgos}
            </span>
            {resumen.caries > 0 && (
              <span className="rounded-full bg-red-50 px-2.5 py-1 font-semibold text-red-700 border border-red-200">
                Caries: {resumen.caries}
              </span>
            )}
            {resumen.obturado > 0 && (
              <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700 border border-blue-200">
                Obturado: {resumen.obturado}
              </span>
            )}
            {resumen.sellante > 0 && (
              <span className="rounded-full bg-teal-50 px-2.5 py-1 font-semibold text-teal-700 border border-teal-200">
                Sellantes: {resumen.sellante}
              </span>
            )}
            {resumen.endodoncia > 0 && (
              <span className="rounded-full bg-violet-50 px-2.5 py-1 font-semibold text-violet-700 border border-violet-200">
                Endodoncia: {resumen.endodoncia}
              </span>
            )}
            {resumen.corona > 0 && (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-700 border border-amber-200">
                Coronas: {resumen.corona}
              </span>
            )}
            {resumen.implante > 0 && (
              <span className="rounded-full bg-sky-50 px-2.5 py-1 font-semibold text-sky-700 border border-sky-200">
                Implantes: {resumen.implante}
              </span>
            )}
            {resumen.extraccion_indicada > 0 && (
              <span className="rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 border border-rose-200">
                Extracción ind.: {resumen.extraccion_indicada}
              </span>
            )}
            {resumen.ausente > 0 && (
              <span className="rounded-full bg-slate-200 px-2.5 py-1 font-semibold text-slate-700">
                Ausentes: {resumen.ausente}
              </span>
            )}
          </div>
        </div>

        {/* Panel lateral: Detalle de pieza seleccionada */}
        <aside className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between border-b border-slate-100 pb-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                Pieza seleccionada
              </span>
              <h4 className="text-lg font-bold text-slate-900">
                Pieza #{piezaSeleccionada}
              </h4>
              <p className="text-xs text-slate-500">
                {piezaInfo?.nombre ?? 'Pieza dental FDI'}
              </p>
              {piezaInfo && (
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600 capitalize">
                    {piezaInfo.arcada}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600 capitalize">
                    {piezaInfo.tipo}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                    {piezaInfo.temporal ? 'Temporal' : 'Permanente'}
                  </span>
                </div>
              )}
            </div>
            {!readOnly && !esDienteLimpio(dienteSeleccionado) && (
              <button
                type="button"
                onClick={() => handleLimpiarPieza(piezaSeleccionada)}
                title="Restablecer pieza a sano"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600 hover:border-red-200 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Estado general de la pieza */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Estado general de la pieza
            </label>
            <select
              disabled={readOnly}
              value={dienteSeleccionado.estadoGeneral}
              onChange={(e) =>
                handleSetEstadoGeneralPieza(piezaSeleccionada, e.target.value as EstadoDental)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
            >
              {ESTADOS_DENTALES.map((est) => (
                <option key={est.codigo} value={est.codigo}>
                  {est.etiqueta} ({est.sigla})
                </option>
              ))}
            </select>
          </div>

          {/* Control por superficie */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Superficies anatómicas
              </span>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => setEstadoActivo('sano')}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-blue-600 cursor-pointer"
                >
                  <Eraser className="h-3 w-3" /> Borrador
                </button>
              )}
            </div>
            <div className="space-y-1.5">
              {SUPERFICIES_INFO.map((sup) => {
                const actual =
                  dienteSeleccionado.superficies.find((s) => s.superficie === sup.codigo)?.estado ??
                  'sano';
                const nombre = piezaInfo
                  ? getNombreSuperficie(sup.codigo, piezaInfo.arcada, piezaInfo.tipo)
                  : sup.etiqueta;
                return (
                  <div
                    key={sup.codigo}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                  >
                    <span className="text-xs font-medium text-slate-700">{nombre}</span>
                    <select
                      disabled={readOnly}
                      value={actual}
                      onChange={(e) =>
                        handleToggleSuperficieInspector(
                          piezaSeleccionada,
                          sup.codigo,
                          e.target.value as EstadoDental
                        )
                      }
                      className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 disabled:bg-slate-100"
                    >
                      {ESTADOS_DENTALES.filter((e) => e.alcance !== 'pieza').map((est) => (
                        <option key={est.codigo} value={est.codigo}>
                          {est.etiqueta}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Observaciones de la pieza */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Notas de la pieza
            </label>
            <textarea
              disabled={readOnly}
              rows={3}
              maxLength={500}
              value={dienteSeleccionado.observaciones}
              onChange={(e) => handleObservacionPieza(piezaSeleccionada, e.target.value)}
              placeholder="Ej: sensibilidad al frío, lesión en esmalte, control en 3 meses..."
              className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
            />
          </div>

          {/* Mini leyenda informativa */}
          <div className="mt-auto flex items-start gap-2 rounded-lg bg-blue-50/70 p-2.5 text-[11px] text-blue-800 border border-blue-100">
            <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            <span>
              La orientación <strong>Mesial / Distal</strong> se ajusta automáticamente según el
              cuadrante para mirar hacia la línea media.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
