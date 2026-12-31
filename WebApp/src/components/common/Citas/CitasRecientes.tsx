import { useCallback, useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import dayjs from "dayjs";
import "dayjs/locale/es";
import { ChevronRight, Clock, CalendarDays } from "lucide-react";
import api from "../../../api/axiosConfig";
import { useNotify } from "../../Context/NotifyContext";
import type { CitaApiResponse, CitaEvent } from "../../../types";
import Modal from "../Modal";
import { DetalleCitaCard } from "./DetalleCitaCard";

dayjs.locale("es");

const formatearFecha = (fecha: string) => {
    const d = dayjs(fecha);
    return d.isValid() ? d.format("DD/MM/YYYY · hh:mm A") : "—";
};

const obtenerIniciales = (nombre?: string) =>
    (nombre ?? "?")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((palabra) => palabra[0].toUpperCase())
        .join("");

const estaEnCurso = (cita: CitaApiResponse, ahora: dayjs.Dayjs) => {
    const inicio = dayjs(cita.fechaInicio);
    const fin = dayjs(cita.fechaFin);
    if (!inicio.isValid() || !fin.isValid()) return false;
    return !ahora.isBefore(inicio) && ahora.isBefore(fin);
};

const getEstadoClase = (codigo?: string) => {
    switch (codigo?.trim().toUpperCase()) {
        case "A":
            return "bg-emerald-50 text-emerald-700 border-emerald-200";
        case "P":
            return "bg-blue-50 text-blue-700 border-blue-200";
        case "R":
            return "bg-amber-50 text-amber-700 border-amber-200";
        case "C":
            return "bg-red-50 text-red-700 border-red-200";
        default:
            return "bg-slate-100 text-slate-600 border-slate-200";
    }
};

interface CitasRecientesProps {
    refreshKey?: number;
    onCitaUpdated?: () => void;
}

export default function CitasRecientes({ refreshKey = 0, onCitaUpdated }: CitasRecientesProps) {
    const { error } = useNotify();
    const [citas, setCitas] = useState<CitaApiResponse[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [ahora, setAhora] = useState(() => dayjs());
    const [selectedCita, setSelectedCita] = useState<CitaEvent | null>(null);

    useEffect(() => {
        const intervalo = setInterval(() => setAhora(dayjs()), 30_000);
        return () => clearInterval(intervalo);
    }, []);

    const cargarRecientes = useCallback(
        async (signal?: AbortSignal) => {
            try {
                setIsLoading(true);
                const response = await api.get("/Citas/Recientes", { signal });
                setCitas((response.data.data ?? []) as CitaApiResponse[]);
            } catch {
                if (signal?.aborted) return;
                error({ titulo: "Ocurrió un error al cargar las citas recientes" });
            } finally {
                if (!signal?.aborted) setIsLoading(false);
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        []
    );

    useEffect(() => {
        const controller = new AbortController();
        void cargarRecientes(controller.signal);
        return () => controller.abort();
    }, [cargarRecientes, refreshKey]);

    const handleOpenCita = (cita: CitaApiResponse) => {
        const start = dayjs(cita.fechaInicio).isValid()
            ? dayjs(cita.fechaInicio).toDate()
            : new Date();
        const end = dayjs(cita.fechaFin).isValid()
            ? dayjs(cita.fechaFin).toDate()
            : dayjs(start).add(60, "minute").toDate();

        setSelectedCita({
            id: cita.id,
            title: `Cita #${cita.id} - ${cita.pacienteNombre}`,
            start,
            end,
            pacienteId: cita.pacienteId,
            observaciones: cita.observaciones,
            pacienteNombre: cita.pacienteNombre,
            estadoCitaCodigo: cita.estadoCitaCodigo,
            estadoCitaDescripcion: cita.estadoCitaDescripcion,
            fechaText: `${dayjs(start).format("DD/MM/YYYY")} ${dayjs(start).format("HH:mm")} - ${dayjs(end).format("HH:mm")}`,
            Recibo: cita.citaRecibo,
            tiposCita: cita.tiposCita ?? [],
            usuarioCreacion: cita.usuarioCreacion,
        });
    };

    const handleCitaUpdated = () => {
        void cargarRecientes();
        onCitaUpdated?.();
    };

    return (
        <section>
            <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-800">Proximas citas</h2>
                    {!isLoading && citas.length > 0 && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                            {citas.length}
                        </span>
                    )}
                </div>
                <NavLink
                    to="/citas"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
                >
                    Ver calendario
                    <ChevronRight className="h-4 w-4" />
                </NavLink>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {isLoading ? (
                    <ul className="divide-y divide-slate-100" aria-busy="true">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <li key={i} className="flex items-center justify-between gap-4 p-4">
                                <div className="flex items-center gap-3.5">
                                    <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
                                    <div className="space-y-2">
                                        <div className="h-3.5 w-40 animate-pulse rounded bg-slate-100" />
                                        <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
                                    </div>
                                </div>
                                <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100" />
                            </li>
                        ))}
                    </ul>
                ) : citas.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                        <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-400">
                            <CalendarDays className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-semibold text-slate-700">
                            No hay citas recientes
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Las próximas citas agendadas aparecerán aquí.
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y divide-slate-100">
                        {citas.map((cita) => {
                            const enCurso = estaEnCurso(cita, ahora);
                            const servicios =
                                cita.tiposCita?.map((t) => t.tipoCitaNombre).join(", ") ?? "";

                            return (
                                <li key={cita.id}>
                                    <button
                                        type="button"
                                        onClick={() => handleOpenCita(cita)}
                                        className={`group flex w-full items-center justify-between gap-4 p-4 text-left transition-colors ${
                                            enCurso
                                                ? "border-l-4 border-l-emerald-500 bg-emerald-50/70 hover:bg-emerald-50"
                                                : "border-l-4 border-l-transparent hover:bg-slate-50"
                                        }`}
                                    >
                                        <div className="flex min-w-0 items-center gap-3.5">
                                            <div
                                                className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                                                    enCurso
                                                        ? "bg-emerald-100 text-emerald-700"
                                                        : "bg-blue-50 text-blue-700"
                                                }`}
                                            >
                                                {obtenerIniciales(cita.pacienteNombre)}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-slate-800 group-hover:text-blue-700">
                                                    {cita.pacienteNombre}
                                                </p>
                                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Clock className="h-3 w-3 text-slate-400" />
                                                        {formatearFecha(cita.fechaInicio)}
                                                    </span>
                                                    {servicios && (
                                                        <>
                                                            <span className="text-slate-300">•</span>
                                                            <span className="truncate max-w-[200px]">
                                                                {servicios}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-shrink-0 items-center gap-2">
                                            {enCurso ? (
                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                                    <span className="relative flex h-2 w-2">
                                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                                                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                                                    </span>
                                                    En curso
                                                </span>
                                            ) : (
                                                <span
                                                    className={`hidden rounded-full border px-2.5 py-0.5 text-xs font-semibold sm:inline-flex ${getEstadoClase(
                                                        cita.estadoCitaCodigo
                                                    )}`}
                                                >
                                                    {cita.estadoCitaDescripcion}
                                                </span>
                                            )}
                                            <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
                                        </div>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <Modal isOpen={Boolean(selectedCita)} onClose={() => setSelectedCita(null)}>
                <DetalleCitaCard
                    onCargarCitas={handleCitaUpdated}
                    selectedCita={selectedCita}
                    setSelectedCita={setSelectedCita}
                    key={selectedCita?.id}
                />
            </Modal>
        </section>
    );
}
