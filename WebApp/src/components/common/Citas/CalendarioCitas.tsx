import { Calendar, dayjsLocalizer, Views, type EventProps, type SlotInfo, type View } from 'react-big-calendar';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import './CalendarCustom.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../../../api/axiosConfig';
import Modal from '../Modal';
import { Plus, RotateCcw, X } from 'lucide-react';
import type { CitaApiResponse, CitaEvent } from '../../../types/index'
import { useNotify } from '../../Context/NotifyContext';
import FormAppointment from '../../Forms/FormAppointment';
import { DetalleCitaCard } from './DetalleCitaCard';
import FormFilterCita from '../../Forms/FormFilterCita';
import type { CitaFiltro } from '../../Forms/FormFilterCita.tsx';
import Popover from '../../common/Popover.tsx';

dayjs.locale('es');

const localizer = dayjsLocalizer(dayjs);

const ESTADOS_LEYENDA = [
  { codigo: 'P', label: 'Pendiente', color: '#2e57df' },
  { codigo: 'A', label: 'Atendido', color: '#16a34a' },
  { codigo: 'R', label: 'Reagendado', color: '#ea580c' },
  { codigo: 'C', label: 'Cancelado', color: '#dc2626' },
];

const SCROLL_TO_TIME = new Date(1970, 0, 1, 8, 0, 0);

const obtenerColorEstado = (codigo: string) => {
  switch (codigo) {
    case 'A': return '#16a34a'; // Atendido (Verde)
    case 'P': return '#2e57df'; // Pendiente (Azul)
    case 'C': return '#dc2626b0'; // Cancelado (Rojo)
    case 'R': return '#ea580c'; // Reagendado (Naranja)
    default: return '#6b7280'; // Gris (Desconocido)
  }
};

function CalendarEventItem({ event }: EventProps<CitaEvent>) {
  const horaInicio = dayjs(event.start).format('HH:mm');
  const servicios = event.tiposCita?.map((t) => t.tipoCitaNombre).join(', ');
  const tooltipText = [
    `${event.pacienteNombre} (#${event.id})`,
    event.fechaText,
    `Estado: ${event.estadoCitaDescripcion || event.estadoCitaCodigo}`,
    servicios ? `Servicios: ${servicios}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div className="rbc-custom-event" title={tooltipText}>
      <span className="rbc-custom-event-time">{horaInicio}</span>
      <span className="rbc-custom-event-title">{event.pacienteNombre}</span>
    </div>
  );
}

export default function CalendarioCitas() {
  const { error: notifyError } = useNotify();
  const [viewDate, setViewDate] = useState(new Date());
  const [currentView, setCurrentView] = useState<View>(Views.MONTH);
  const [eventos, setEventos] = useState<CitaEvent[]>([]);
  const [selectedCita, setSelectedCita] = useState<CitaEvent | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isFormCitaNuevoOpen, setIsFormCitaNuevoOpen] = useState(false);
  const [initialSlotDate, setInitialSlotDate] = useState<Date | null>(null);

  // Estados para Filtros
  const [showFilter, setShowFilter] = useState(false);
  const [filtroCita, setFiltroCita] = useState<CitaFiltro>({});

  const cargarCitas = useCallback(async (filtro?: CitaFiltro, esLimpieza: boolean = false) => {
    setIsLoading(true);
    try {
      const filtroUsar = esLimpieza
        ? {}
        : (filtro ?? filtroCita);
      const response = await api.get(`/Citas`, {
        params: {
          fechaDesde: filtroUsar.FechaDesde ?? null,
          fechaHasta: filtroUsar.FechaHasta ?? null,
          pacienteNombre: filtroUsar.PacienteNombre ?? null,
          estadoCitaCodigo: filtroUsar.EstadoCitaCodigo ?? null,
          tipoCitaId: filtroUsar.TipoCitaId ?? null
        },
      });

      const citas = response.data.data as CitaApiResponse[];

      const mappedEvents = citas.map((cita) => {
        const start = dayjs(cita.fechaInicio).isValid() ? dayjs(cita.fechaInicio).toDate() : new Date();
        const end = dayjs(cita.fechaFin).isValid() ? dayjs(cita.fechaFin).toDate() : dayjs(start).add(60, 'minute').toDate();
        const pacienteNombre = cita.pacienteNombre;
        return {
          id: cita.id,
          title: `Cita #${cita.id} - ${pacienteNombre}`,
          start,
          end,
          pacienteId: cita.pacienteId,
          tiposCita: cita.tiposCita ?? [],
          observaciones: cita.observaciones,
          pacienteNombre,
          estadoCitaCodigo: cita.estadoCitaCodigo,
          estadoCitaDescripcion: cita.estadoCitaDescripcion,
          fechaText: `${dayjs(start).format('DD/MM/YYYY')} ${dayjs(start).format('HH:mm')} - ${dayjs(end).format('HH:mm')}`,
          Recibo: cita.citaRecibo,
          usuarioCreacion: cita.usuarioCreacion
        };
      });

      setEventos(mappedEvents);
    } catch (err) {
      console.error('Error al cargar citas:', err);
      notifyError({
        titulo: 'Error',
        descripcion: 'No se pudieron cargar las citas. Intente nuevamente.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [filtroCita, notifyError]);

  const handleFormSuccessCita = async () => {
    setIsFormCitaNuevoOpen(false);
    setInitialSlotDate(null);
    setSelectedCita(null);
    cargarCitas();
  };

  useEffect(() => {
    cargarCitas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectEvent = useCallback((evento: CitaEvent) => {
    setSelectedCita(evento);
  }, []);

  const handleSelectSlot = useCallback((slotInfo: SlotInfo) => {
    setInitialSlotDate(slotInfo.start);
    setIsFormCitaNuevoOpen(true);
  }, []);

  const handleViewChange = useCallback((newView: View) => {
    setCurrentView(newView);
  }, []);

  const handleNavigate = useCallback((newDate: Date) => {
    setViewDate(newDate);
  }, []);

  const eventPropGetter = useCallback((evento: CitaEvent) => ({
    style: {
      backgroundColor: obtenerColorEstado(evento.estadoCitaCodigo),
      borderRadius: '6px',
      border: 'none',
      color: 'white',
      opacity: 0.95,
      boxShadow: '0 1px 2px rgba(15, 23, 42, 0.12)',
      padding: '2px 6px',
    },
  }), []);

  const calendarComponents = useMemo(() => ({
    event: CalendarEventItem,
  }), []);

  const applyFilters = (filtro: CitaFiltro) => {
    setFiltroCita(filtro);
    cargarCitas(filtro, false);
    setShowFilter(false);
  };

  const clearFilters = () => {
    setFiltroCita({});
    cargarCitas({}, true);
    setShowFilter(false);
  };

  const toggleEstadoFiltro = (codigo: string) => {
    const nuevoEstado = filtroCita.EstadoCitaCodigo === codigo ? undefined : codigo;
    const nuevoFiltro: CitaFiltro = { ...filtroCita, EstadoCitaCodigo: nuevoEstado };
    setFiltroCita(nuevoFiltro);
    cargarCitas(nuevoFiltro, false);
  };

  const activeFilterCount = useMemo(() => {
    return [
      filtroCita.FechaDesde,
      filtroCita.FechaHasta,
      filtroCita.PacienteNombre,
      filtroCita.EstadoCitaCodigo,
      filtroCita.TipoCitaId,
    ].filter(Boolean).length;
  }, [filtroCita]);

  const handleOpenNuevaCita = () => {
    setInitialSlotDate(null);
    setIsFormCitaNuevoOpen(true);
  };

  const handleCloseNuevaCita = () => {
    setIsFormCitaNuevoOpen(false);
    setInitialSlotDate(null);
  };

  return (
    <div className="font-sans antialiased text-gray-900">
      {/* Barra superior de acciones y leyenda */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm font-medium text-sm"
            onClick={handleOpenNuevaCita}
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Cita</span>
          </button>

          <Popover
            classChild={`flex items-center px-3.5 py-2 border rounded-xl transition-all font-medium text-sm ${
              activeFilterCount > 0
                ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
            }`}
            children={
              <div className="text-sm text-slate-600">
                <FormFilterCita ApplyFilters={applyFilters} filtroActual={filtroCita} onCancel={clearFilters} />
              </div>
            }
            isOpen={showFilter}
            onToggle={() => setShowFilter(!showFilter)}
          />

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              title="Limpiar filtros activos"
            >
              <X className="w-3.5 h-3.5" />
              <span>Limpiar ({activeFilterCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => cargarCitas()}
            disabled={isLoading}
            className="p-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all disabled:opacity-50"
            title="Recargar citas"
          >
            <RotateCcw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Leyenda interactiva por estado */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400 mr-1">
            {eventos.length} {eventos.length === 1 ? 'cita' : 'citas'}
          </span>
          {ESTADOS_LEYENDA.map((estado) => {
            const isActive = filtroCita.EstadoCitaCodigo === estado.codigo;
            return (
              <button
                key={estado.codigo}
                type="button"
                onClick={() => toggleEstadoFiltro(estado.codigo)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
                title={`Filtrar por ${estado.label}`}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: estado.color }}
                />
                <span>{estado.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenedor principal del calendario */}
      <div className="relative h-[74vh] min-h-[540px] bg-white rounded-2xl border border-slate-200 shadow-sm p-3 sm:p-4">
        {isLoading && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 rounded-2xl flex items-center justify-center">
            <span className="px-4 py-2 bg-white border border-slate-200 rounded-xl shadow-sm text-blue-600 text-sm font-semibold animate-pulse">
              Cargando citas...
            </span>
          </div>
        )}

        <Calendar
          localizer={localizer}
          events={eventos}
          defaultView={Views.MONTH}
          date={viewDate}
          view={currentView}
          onView={handleViewChange}
          onNavigate={handleNavigate}
          step={30}
          timeslots={2}
          scrollToTime={SCROLL_TO_TIME}
          dayLayoutAlgorithm="no-overlap"
          eventPropGetter={eventPropGetter}
          components={calendarComponents}
          style={{ height: '100%' }}
          popup={true}
          messages={{
            next: 'Sig.',
            previous: 'Ant.',
            today: 'Hoy',
            month: 'Mes',
            week: 'Semana',
            day: 'Día',
            agenda: 'Agenda',
            date: 'Fecha',
            time: 'Hora',
            event: 'Cita',
            allDay: 'Todo el día',
            yesterday: 'Ayer',
            tomorrow: 'Mañana',
            noEventsInRange: 'No hay citas en este rango de fechas.',
            showMore: (total) => `+${total} más`,
          }}
          views={[Views.MONTH, Views.WEEK, Views.DAY, Views.AGENDA]}
          onSelectEvent={handleSelectEvent}
          selectable={true}
          onSelectSlot={handleSelectSlot}
        />
      </div>

      <p className="mt-2 text-xs text-slate-400">
        Haz clic en un día u horario vacío para agendar una nueva cita rápidamente.
      </p>

      <Modal isOpen={Boolean(selectedCita)} onClose={() => setSelectedCita(null)}>
        <DetalleCitaCard
          onCargarCitas={cargarCitas}
          selectedCita={selectedCita}
          setSelectedCita={setSelectedCita}
          key={selectedCita?.id}
        />
      </Modal>

      <Modal isOpen={isFormCitaNuevoOpen} onClose={handleCloseNuevaCita}>
        <FormAppointment
          OnSuccess={handleFormSuccessCita}
          idCita={0}
          initialStartDate={initialSlotDate}
        />
      </Modal>
    </div>
  );
}