import {
    CalendarDays,
    ChevronRight,
    ClipboardList,
    DollarSign,
    Plus,
    RotateCcw,
    UserPlus,
    Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import Modal from '../Modal';
import FormAppointment from '../../Forms/FormAppointment';
import FormPatient from '../../Forms/FormPatient';
import { useNotify } from '../../Context/NotifyContext';
import { useAuth } from '../../Context/AuthContext';
import api from '../../../api/axiosConfig';
import MonthYearPicker from './MonthYearPicker';
import ValidaMesAnterior from './ValidaMesAnterior';
import CitasRecientes from './CitasRecientes';

dayjs.locale('es');

const formatToYYYYMM = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}${month}`;
};

const getSaludo = () => {
    const hora = new Date().getHours();
    if (hora < 12) return 'Buenos días';
    if (hora < 19) return 'Buenas tardes';
    return 'Buenas noches';
};

const formatNumero = (valor: number) =>
    new Intl.NumberFormat('es-NI', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(valor);

export interface TotalMoneda {
    idMoneda: number;
    sumaTotal: number;
    moneda: string;
    changeMes: number;
}

export interface ReciboResumen {
    totalMonedas: TotalMoneda[];
}

export interface CitasResumen {
    total: number;
    porcentajeCitasMes: number;
}

export interface PacientesResumen {
    total: number;
    porcentajePacientesMes: number;
}

export interface DashboardResumen {
    citas: CitasResumen;
    recibo: ReciboResumen;
    pacientes: PacientesResumen;
}

export default function ClinicalOverviewPanel() {
    const { user } = useAuth();
    const { success, error: notifyError } = useNotify();
    const [isFormCitaNuevoOpen, setIsFormCitaNuevoOpen] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
    const [anioMes, setAnioMes] = useState<string>(() => formatToYYYYMM(new Date()));
    const [dashboardData, setDashboardData] = useState<DashboardResumen | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [refreshKey, setRefreshKey] = useState(0);

    const fetchDashboard = useCallback(async (periodo: string) => {
        if (!periodo) return;
        try {
            setIsLoading(true);
            const response = await api.get<DashboardResumen>(`/Dashboard/${periodo}`);
            setDashboardData(response.data);
        } catch (err) {
            console.error(err);
            notifyError({
                titulo: 'Error al cargar el resumen',
                descripcion: 'No se pudieron obtener las métricas del mes seleccionado.',
            });
        } finally {
            setIsLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        void fetchDashboard(anioMes);
    }, [anioMes, fetchDashboard]);

    const handleChangeMonthPicker = (date: Date) => {
        setSelectedDate(date);
        setAnioMes(formatToYYYYMM(date));
    };

    const handleRefreshAll = () => {
        void fetchDashboard(anioMes);
        setRefreshKey((k) => k + 1);
    };

    const handleFormSuccessPatient = (id: number, isEdit: boolean) => {
        setIsModalOpen(false);
        success({
            titulo: '¡Operación exitosa!',
            descripcion: `Paciente ${isEdit ? 'actualizado' : 'agregado'} correctamente con ID: ${id}`,
        });
        void fetchDashboard(anioMes);
    };

    const handleFormSuccessCita = () => {
        setIsFormCitaNuevoOpen(false);
        handleRefreshAll();
    };

    const monedasOrdenadas = useMemo(
        () => [...(dashboardData?.recibo?.totalMonedas ?? [])].sort((a, b) => a.idMoneda - b.idMoneda),
        [dashboardData]
    );

    const periodoTexto = useMemo(() => {
        const formatted = dayjs(selectedDate).format('MMMM [de] YYYY');
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }, [selectedDate]);

    const fechaHoyTexto = useMemo(() => {
        const formatted = dayjs().format('dddd, D [de] MMMM');
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }, []);

    return (
        <div className="space-y-8">
            {/* Cabecera del Panel */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                        {getSaludo()}
                        {user?.username ? `, ${user.username}` : ''}
                    </h1>
                    <p className="mt-1 text-sm font-medium text-slate-500">
                        {fechaHoyTexto} · Mostrando resumen de{' '}
                        <span className="font-semibold text-slate-700">{periodoTexto}</span>
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <MonthYearPicker
                        onChange={handleChangeMonthPicker}
                        selectedDate={selectedDate}
                    />
                    <button
                        type="button"
                        onClick={handleRefreshAll}
                        disabled={isLoading}
                        className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
                        title="Actualizar datos"
                        aria-label="Actualizar datos"
                    >
                        <RotateCcw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </div>

            {/* Rejilla de Métricas Principales */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {/* Tarjeta 1: Pacientes */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                    <div className="mb-4 flex items-start justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Pacientes registrados
                        </h3>
                        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                            <Users className="h-5 w-5" />
                        </div>
                    </div>
                    {isLoading ? (
                        <div className="space-y-2.5">
                            <div className="h-9 w-20 animate-pulse rounded-lg bg-slate-100" />
                            <div className="h-5 w-36 animate-pulse rounded-full bg-slate-100" />
                        </div>
                    ) : (
                        <>
                            <div className="mb-3">
                                <span className="text-4xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                                    {dashboardData?.pacientes?.total ?? 0}
                                </span>
                            </div>
                            <ValidaMesAnterior
                                value={dashboardData?.pacientes?.porcentajePacientesMes ?? 0}
                            />
                        </>
                    )}
                </div>

                {/* Tarjeta 2: Ingresos (Multi-moneda) */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                    <div className="mb-4 flex items-start justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Ingresos totales
                        </h3>
                        <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                            <DollarSign className="h-5 w-5" />
                        </div>
                    </div>
                    {isLoading ? (
                        <div className="space-y-2.5">
                            <div className="h-7 w-40 animate-pulse rounded-lg bg-slate-100" />
                            <div className="h-7 w-32 animate-pulse rounded-lg bg-slate-100" />
                        </div>
                    ) : monedasOrdenadas.length === 0 ? (
                        <div className="py-2">
                            <span className="text-2xl font-bold text-slate-300 tabular-nums">0.00</span>
                            <p className="mt-1 text-xs text-slate-400">
                                Sin ingresos registrados en este mes
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {monedasOrdenadas.map((moneda) => (
                                <div
                                    key={moneda.idMoneda}
                                    className="flex flex-wrap items-center justify-between gap-2"
                                >
                                    <div className="flex items-baseline gap-1.5">
                                        <span className="text-sm font-bold text-emerald-700">
                                            {moneda.moneda}
                                        </span>
                                        <span className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                                            {formatNumero(moneda.sumaTotal ?? 0)}
                                        </span>
                                    </div>
                                    <ValidaMesAnterior value={moneda.changeMes} compact />
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Tarjeta 3: Citas */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                    <div className="mb-4 flex items-start justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Citas programadas
                        </h3>
                        <div className="rounded-xl bg-rose-50 p-2.5 text-rose-600">
                            <CalendarDays className="h-5 w-5" />
                        </div>
                    </div>
                    {isLoading ? (
                        <div className="space-y-2.5">
                            <div className="h-9 w-20 animate-pulse rounded-lg bg-slate-100" />
                            <div className="h-5 w-36 animate-pulse rounded-full bg-slate-100" />
                        </div>
                    ) : (
                        <>
                            <div className="mb-3">
                                <span className="text-4xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                                    {dashboardData?.citas?.total ?? 0}
                                </span>
                            </div>
                            <ValidaMesAnterior
                                value={dashboardData?.citas?.porcentajeCitasMes ?? 0}
                            />
                        </>
                    )}
                </div>
            </div>

            {/* Sección Inferior: Acciones Rápidas y Citas Recientes */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                {/* Columna Izquierda: Acciones Rápidas */}
                <div className="lg:col-span-1">
                    <h2 className="mb-4 text-lg font-bold text-slate-800">Acciones rápidas</h2>
                    <div className="flex flex-col gap-3">
                        <button
                            type="button"
                            onClick={() => setIsFormCitaNuevoOpen(true)}
                            className="group flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-slate-700 shadow-sm transition hover:bg-slate-100 active:bg-slate-200"
                        >
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-white/15 p-2">
                                    <Plus className="h-5 w-5" />
                                </div>
                                <div className="text-left">
                                    <span className="block text-sm font-bold">Nueva cita</span>
                                    <span className="block text-xs text-slate-500">
                                        Agendar un paciente ahora
                                    </span>
                                </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-blue-200 transition group-hover:translate-x-0.5 group-hover:text-white" />
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsModalOpen(true)}
                            className="group flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50/40"
                        >
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                                    <UserPlus className="h-5 w-5" />
                                </div>
                                <div className="text-left">
                                    <span className="block text-sm font-semibold text-slate-800">
                                        Registrar paciente
                                    </span>
                                    <span className="block text-xs text-slate-500">
                                        Crear nueva ficha clínica
                                    </span>
                                </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                        </button>

                        <NavLink
                            to="/citas"
                            className="group flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:bg-blue-50/40"
                        >
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
                                    <CalendarDays className="h-5 w-5" />
                                </div>
                                <div className="text-left">
                                    <span className="block text-sm font-semibold text-slate-800">
                                        Calendario de citas
                                    </span>
                                    <span className="block text-xs text-slate-500">
                                        Vista por mes, semana o día
                                    </span>
                                </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                        </NavLink>

                        <NavLink
                            to="/citasListado"
                            className="group flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-amber-200 hover:bg-amber-50/40"
                        >
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                                    <ClipboardList className="h-5 w-5" />
                                </div>
                                <div className="text-left">
                                    <span className="block text-sm font-semibold text-slate-800">
                                        Listado de citas
                                    </span>
                                    <span className="block text-xs text-slate-500">
                                        Filtrar, revisar y cobrar
                                    </span>
                                </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-amber-600" />
                        </NavLink>
                    </div>
                </div>

                {/* Columna Derecha: Citas Recientes interactivas */}
                <div className="lg:col-span-2">
                    <CitasRecientes
                        refreshKey={refreshKey}
                        onCitaUpdated={() => void fetchDashboard(anioMes)}
                    />
                </div>
            </div>

            <Modal isOpen={isFormCitaNuevoOpen} onClose={() => setIsFormCitaNuevoOpen(false)}>
                <FormAppointment OnSuccess={handleFormSuccessCita} idCita={0} />
            </Modal>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
                <FormPatient OnSuccess={handleFormSuccessPatient} idPaciente={0} />
            </Modal>
        </div>
    );
}
