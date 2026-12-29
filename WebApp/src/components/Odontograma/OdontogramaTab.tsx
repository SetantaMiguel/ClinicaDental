import { useCallback, useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import {
  Save,
  RotateCcw,
  CalendarDays,
  AlertCircle,
  CheckCircle2,
  Printer,
  FilePlus2,
} from 'lucide-react';
import api from '../../api/axiosConfig';
import LoadingDental from '../common/LoadingDental';
import { useNotify } from '../Context/NotifyContext';
import Odontograma from './Odontograma';
import type {
  GuardarOdontogramaDTO,
  OdontogramaDTO,
  OdontogramaDienteDTO,
  TipoDenticion,
} from '../../types/Odontograma';

interface OdontogramaTabProps {
  pacienteId: number;
}

const crearSnapshot = (
  tipo: TipoDenticion,
  obs: string,
  listaDientes: OdontogramaDienteDTO[]
) =>
  JSON.stringify({
    tipo,
    obs,
    dientes: [...listaDientes]
      .sort((a, b) => a.numeroPieza - b.numeroPieza)
      .map((d) => ({
        numeroPieza: d.numeroPieza,
        estadoGeneral: d.estadoGeneral,
        observaciones: d.observaciones,
        superficies: [...d.superficies]
          .sort((a, b) => a.superficie.localeCompare(b.superficie))
          .map((s) => ({
            superficie: s.superficie,
            estado: s.estado,
            observacion: s.observacion ?? null,
          })),
      })),
  });

export default function OdontogramaTab({ pacienteId }: OdontogramaTabProps) {
  const { success, error } = useNotify();

  const [odontogramaId, setOdontogramaId] = useState<number | null>(null);
  const [tipoDenticion, setTipoDenticion] = useState<TipoDenticion>('adulto');
  const [observaciones, setObservaciones] = useState<string>('');
  const [dientes, setDientes] = useState<OdontogramaDienteDTO[]>([]);
  const [fechaActualizacion, setFechaActualizacion] = useState<string | null>(null);
  const [snapshotOriginal, setSnapshotOriginal] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const isDirty =
    pacienteId > 0 &&
    snapshotOriginal !== '' &&
    crearSnapshot(tipoDenticion, observaciones, dientes) !== snapshotOriginal;

  const aplicarOdontograma = useCallback((data: OdontogramaDTO | null) => {
    if (!data) {
      setOdontogramaId(null);
      setTipoDenticion('adulto');
      setObservaciones('');
      setDientes([]);
      setFechaActualizacion(null);
      setSnapshotOriginal(crearSnapshot('adulto', '', []));
      return;
    }

    const tipo: TipoDenticion =
      data.tipoDenticion === 'pediatrico' || data.tipoDenticion === 'mixto'
        ? data.tipoDenticion
        : 'adulto';
    const obs = data.observaciones ?? '';
    const lista = data.dientes ?? [];

    setOdontogramaId(data.id);
    setTipoDenticion(tipo);
    setObservaciones(obs);
    setDientes(lista);
    setFechaActualizacion(data.fechaActualizacion || data.fechaRegistro || null);
    setSnapshotOriginal(crearSnapshot(tipo, obs, lista));
  }, []);

  const cargarOdontograma = useCallback(
    async (pid: number) => {
      if (!pid || pid <= 0) {
        aplicarOdontograma(null);
        setSnapshotOriginal('');
        return;
      }

      setIsLoading(true);
      try {
        const res = await api.get<OdontogramaDTO>(`/Odontograma/paciente/${pid}`);
        aplicarOdontograma(res.data);
      } catch (err) {
        const axiosErr = err as AxiosError;
        if (axiosErr.response?.status === 404) {
          aplicarOdontograma(null);
        } else {
          console.error('Error al cargar odontograma:', err);
          error({
            titulo: 'Error al cargar',
            descripcion: 'No se pudo obtener el odontograma del paciente.',
          });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [aplicarOdontograma, error]
  );

  useEffect(() => {
    cargarOdontograma(pacienteId);
  }, [pacienteId, cargarOdontograma]);

  const buildPayload = (): GuardarOdontogramaDTO => ({
    pacienteId,
    tipoDenticion,
    observaciones: observaciones.trim(),
    dientes: dientes.map((d) => ({
      numeroPieza: d.numeroPieza,
      estadoGeneral: d.estadoGeneral,
      observaciones: d.observaciones?.trim() ?? '',
      superficies: d.superficies
        .filter((s) => s.estado !== 'sano')
        .map((s) => ({
          superficie: s.superficie,
          estado: s.estado,
          observacion: s.observacion ?? null,
        })),
    })),
  });

  const handleGuardar = async (comoNuevoRegistro = false) => {
    if (!pacienteId || pacienteId <= 0) return;

    setIsSaving(true);
    try {
      const payload = buildPayload();
      const response =
        odontogramaId && !comoNuevoRegistro
          ? await api.put<OdontogramaDTO>(`/Odontograma/${odontogramaId}`, payload)
          : await api.post<OdontogramaDTO>('/Odontograma', payload);

      aplicarOdontograma(response.data);
      success({
        titulo: comoNuevoRegistro ? 'Nuevo odontograma creado' : 'Odontograma guardado',
        descripcion: `Registro #${response.data.id} actualizado correctamente.`,
      });
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      console.error('Error al guardar odontograma:', err);
      error({
        titulo: 'Error al guardar',
        descripcion:
          axiosErr.response?.data?.message || 'No se pudo guardar el odontograma.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDescartarCambios = () => {
    if (!snapshotOriginal) return;
    const parsed = JSON.parse(snapshotOriginal) as {
      tipo: TipoDenticion;
      obs: string;
      dientes: OdontogramaDienteDTO[];
    };
    setTipoDenticion(parsed.tipo);
    setObservaciones(parsed.obs);
    setDientes(parsed.dientes);
  };

  return (
    <div className="space-y-4 pt-4">
      <LoadingDental isLoading={isLoading || isSaving} />

      {/* Barra de estado y acciones */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          {isDirty ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
              <AlertCircle className="h-3.5 w-3.5" /> Cambios sin guardar
            </span>
          ) : odontogramaId ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Registro #{odontogramaId} guardado
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
              Nuevo odontograma
            </span>
          )}

          {fechaActualizacion && (
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <CalendarDays className="h-3.5 w-3.5" />
              Última actualización: {new Date(fechaActualizacion).toLocaleString()}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-4 w-4" /> Imprimir
          </button>

          {isDirty && (
            <button
              type="button"
              onClick={handleDescartarCambios}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" /> Descartar
            </button>
          )}

          {odontogramaId && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleGuardar(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 transition hover:bg-blue-100 disabled:opacity-60 cursor-pointer"
            >
              <FilePlus2 className="h-4 w-4" /> Guardar como nuevo
            </button>
          )}

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleGuardar(false)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {odontogramaId ? 'Guardar cambios' : 'Guardar odontograma'}
          </button>
        </div>
      </div>

      {/* Componente Odontograma interactivo */}
      <Odontograma
        dientes={dientes}
        onChange={setDientes}
        tipoDenticion={tipoDenticion}
        onTipoDenticionChange={setTipoDenticion}
        readOnly={pacienteId <= 0}
      />

      {/* Observaciones generales */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
          Observaciones generales del odontograma
        </label>
        <textarea
          rows={3}
          maxLength={1000}
          disabled={pacienteId <= 0}
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          placeholder="Diagnóstico general, plan de tratamiento sugerido, higiene oral, etc."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
        />
      </div>
    </div>
  );
}
