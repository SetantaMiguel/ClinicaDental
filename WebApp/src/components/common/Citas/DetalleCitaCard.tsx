import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  FileText,
  Receipt,
  Stethoscope,
  User,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import ReciboCitaForm from '../../Forms/FormReciboCita';
import type { CitaEvent } from '../../../types';
import { useConfirm } from '../../Context/ConfirmProvider';
import { useNotify } from '../../Context/NotifyContext';
import api from '../../../api/axiosConfig';
import Modal from '../Modal';
import FormAppointment from '../../Forms/FormAppointment';

interface DetalleCitaCardProps {
  selectedCita: CitaEvent | null;
  setSelectedCita: (cita: CitaEvent | null) => void;
  onCargarCitas: () => void;
}

const getEstadoBadge = (codigo?: string) => {
  switch (codigo?.trim().toUpperCase()) {
    case 'A':
      return {
        label: 'Atendida',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dotClass: 'bg-emerald-500',
      };
    case 'P':
      return {
        label: 'Pendiente',
        className: 'bg-blue-50 text-blue-700 border-blue-200',
        dotClass: 'bg-blue-500',
      };
    case 'R':
      return {
        label: 'Reagendada',
        className: 'bg-amber-50 text-amber-700 border-amber-200',
        dotClass: 'bg-amber-500',
      };
    case 'C':
      return {
        label: 'Cancelada',
        className: 'bg-red-50 text-red-700 border-red-200',
        dotClass: 'bg-red-500',
      };
    default:
      return {
        label: 'Sin estado',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
        dotClass: 'bg-slate-400',
      };
  }
};

export const DetalleCitaCard: React.FC<DetalleCitaCardProps> = ({
  selectedCita,
  setSelectedCita,
  onCargarCitas,
}) => {
  const { confirm } = useConfirm();
  const { success: notifySuccess, error: notifyError, info: notifyInfo } = useNotify();
  const [paso, setPaso] = useState<1 | 2>(1);
  const [isFormCitaOpenReagendar, setIsFormCitaOpenReagendar] = useState(false);

  if (!selectedCita) return null;

  const estadoCodigo = selectedCita.estadoCitaCodigo?.trim().toUpperCase();
  const esCancelada = estadoCodigo === 'C';
  const yaPagada = Boolean(selectedCita.Recibo);
  const puedeProcesar = !esCancelada && !yaPagada;
  const estadoBadge = getEstadoBadge(selectedCita.estadoCitaCodigo);
  const tiposCita = selectedCita.tiposCita ?? [];

  const handleMarcarAtendida = () => {
    setPaso(2);
  };

  const handleCancelarCita = async () => {
    const isConfirmed = await confirm({
      title: 'Cancelar Cita',
      message: `¿Estás seguro de que deseas cancelar la cita de ${selectedCita.pacienteNombre}?`,
      confirmText: 'Sí, Cancelar',
      cancelText: 'Volver',
    });

    if (!isConfirmed) {
      notifyInfo({
        titulo: 'Operación cancelada',
        descripcion: 'La cita no ha sido cancelada.',
      });
      return;
    }

    try {
      const response = await api.patch(`/Citas/Cancelar/${selectedCita.id}`);
      if (response.status === 200) {
        notifySuccess({
          titulo: 'Cita cancelada',
          descripcion: 'La cita ha sido cancelada exitosamente.',
        });
        setSelectedCita(null);
        onCargarCitas();
      }
    } catch (err) {
      console.error('Error al cancelar la cita:', err);
      notifyError({
        titulo: 'Error',
        descripcion: 'Ocurrió un problema al intentar cancelar la cita.',
      });
    }
  };

  const handleFormSuccessCita = () => {
    setIsFormCitaOpenReagendar(false);
    setSelectedCita(null);
    onCargarCitas();
  };

  return (
    <div
      className={`flex flex-col rounded-2xl bg-white p-5 sm:p-6 text-slate-700 w-full transition-all duration-300 ${
        yaPagada && paso === 1 ? 'min-w-[min(86vw,780px)]' : 'min-w-[min(86vw,640px)]'
      } max-w-4xl`}
    >
      {/* Encabezado */}
      <div className="mb-5 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          {paso === 2 && (
            <button
              type="button"
              onClick={() => setPaso(1)}
              className="mt-0.5 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              title="Volver al detalle"
              aria-label="Volver al detalle"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {paso === 1 ? `Cita #${selectedCita.id}` : `Cobrar cita #${selectedCita.id}`}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${estadoBadge.className}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${estadoBadge.dotClass}`} />
                {selectedCita.estadoCitaDescripcion || estadoBadge.label}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {paso === 1
                ? 'Revisa la información de la cita y gestiona su estado'
                : 'Confirma los servicios realizados y registra el pago'}
            </p>
          </div>
        </div>

        {/* Indicador de pasos cuando la cita es procesable */}
        {puedeProcesar && (
          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setPaso(1)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                paso === 1
                  ? 'bg-slate-900 text-white'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              {paso === 2 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span>1</span>}
              Detalle
            </button>
            <span className="h-px w-4 bg-slate-200" />
            <button
              type="button"
              onClick={() => setPaso(2)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                paso === 2
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              <span>2</span>
              Cobro
            </button>
          </div>
        )}
      </div>

      {/* Paso 1: Detalle de la Cita */}
      {paso === 1 && (
        <div className="flex flex-col gap-6">
          <div className={`flex flex-col gap-6 ${yaPagada ? 'lg:flex-row' : ''}`}>
            {/* Información principal */}
            <div className={`flex flex-col gap-4 ${yaPagada ? 'lg:w-3/5' : 'w-full'}`}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Paciente */}
                <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="flex-shrink-0 rounded-lg bg-blue-100 p-2.5 text-blue-700">
                    <User className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Paciente
                    </span>
                    <NavLink
                      to={`/historialClinico/${selectedCita.pacienteId}`}
                      className="mt-0.5 block truncate text-sm font-bold text-blue-700 transition hover:text-blue-900 hover:underline"
                      title="Ver historial clínico"
                    >
                      {selectedCita.pacienteNombre}
                    </NavLink>
                    <span className="text-xs text-slate-400">Ver historial clínico</span>
                  </div>
                </div>

                {/* Fecha y hora */}
                <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="flex-shrink-0 rounded-lg bg-indigo-100 p-2.5 text-indigo-700">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Fecha y hora
                    </span>
                    <span className="mt-0.5 block text-sm font-bold text-slate-800">
                      {selectedCita.fechaText || 'No disponible'}
                    </span>
                  </div>
                </div>

                {/* Servicios configurados */}
                <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:col-span-2">
                  <div className="flex-shrink-0 rounded-lg bg-purple-100 p-2.5 text-purple-700">
                    <Stethoscope className="h-5 w-5" />
                  </div>
                  <div className="w-full">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Servicios programados
                    </span>
                    {tiposCita.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {tiposCita.map((tipo) => (
                          <span
                            key={tipo.idTipoCita}
                            className="inline-flex items-center rounded-lg border border-purple-200 bg-white px-2.5 py-1 text-xs font-semibold text-purple-800 shadow-sm"
                          >
                            {tipo.tipoCitaNombre}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="mt-1 block text-sm italic text-slate-400">
                        Sin servicios asignados
                      </span>
                    )}
                  </div>
                </div>

                {/* Observaciones */}
                {selectedCita.observaciones && (
                  <div className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/50 p-4 sm:col-span-2">
                    <div className="flex-shrink-0 rounded-lg bg-amber-100 p-2.5 text-amber-700">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="w-full">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-amber-700/80">
                        Observaciones
                      </span>
                      <p className="mt-1 text-sm leading-relaxed text-slate-700">
                        {selectedCita.observaciones}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Metadata sutil */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                  Creada por:{' '}
                  <strong className="font-semibold text-slate-700">
                    {selectedCita.usuarioCreacion || 'No disponible'}
                  </strong>
                </span>
                {esCancelada && (
                  <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                    <XCircle className="h-3.5 w-3.5" />
                    Cita cancelada
                  </span>
                )}
              </div>
            </div>

            {/* Comprobante de pago (solo lectura) */}
            {yaPagada && (
              <div className="flex flex-col lg:w-2/5 lg:border-l lg:border-slate-200 lg:pl-6">
                <div className="mb-3 flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                    <Receipt className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-bold tracking-tight text-slate-900">
                    Comprobante de pago
                  </h3>
                </div>
                <div className="flex-1 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50">
                  <ReciboCitaForm
                    isReadOnly={true}
                    onSuccess={() => {}}
                    idCita={selectedCita.id}
                    idCitaRecibo={selectedCita.Recibo?.idRecibo}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Barra de acciones directas (1 clic) */}
          {puedeProcesar && (
            <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelarCita}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 hover:border-red-300"
                >
                  <XCircle className="h-4 w-4" />
                  Cancelar cita
                </button>
                <button
                  type="button"
                  onClick={() => setIsFormCitaOpenReagendar(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-200 bg-white px-3.5 py-2 text-sm font-semibold text-amber-700 transition hover:bg-amber-50 hover:border-amber-300"
                >
                  <CalendarClock className="h-4 w-4" />
                  Reagendar
                </button>
              </div>

              <button
                type="button"
                onClick={handleMarcarAtendida}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-100"
              >
                <CreditCard className="h-4 w-4" />
                Cobrar y atender
              </button>
            </div>
          )}
        </div>
      )}

      {/* Paso 2: Procesamiento y Cobro */}
      {paso === 2 && (
        <div className="space-y-4">
          {/* Resumen compacto de contexto */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-sm">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <User className="h-4 w-4 text-blue-600" />
              <span>{selectedCita.pacienteNombre}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Calendar className="h-3.5 w-3.5 text-blue-600" />
              <span>{selectedCita.fechaText || 'No disponible'}</span>
            </div>
          </div>

          <ReciboCitaForm
            isReadOnly={false}
            onCancel={() => setPaso(1)}
            onSuccess={() => {
              setSelectedCita(null);
              setPaso(1);
              onCargarCitas();
            }}
            idCita={selectedCita.id}
            idCitaRecibo={0}
          />
        </div>
      )}

      <Modal isOpen={isFormCitaOpenReagendar} onClose={() => setIsFormCitaOpenReagendar(false)}>
        <FormAppointment OnSuccess={handleFormSuccessCita} idCita={selectedCita.id} />
      </Modal>
    </div>
  );
};
