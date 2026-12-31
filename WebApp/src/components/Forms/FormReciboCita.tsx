import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ArrowLeftRight,
    Banknote,
    Calculator,
    Check,
    CreditCard,
    Landmark,
    Loader2,
    Plus,
    Receipt,
    RotateCcw,
    Trash2,
    X,
} from 'lucide-react';
import api from '../../api/axiosConfig';
import { useNotify } from '../Context/NotifyContext';
import MonedaComboBox from '../CombosBox/MonedaComboBox';
import LoadingDental from '../common/LoadingDental';

interface CitaRecibo {
    idRecibo: number;
    citaId: number;
    montoNeto: number | string;
    observaciones: string;
    medioPago: number;
    idMoneda: number;
}

interface TipoCitaProcesable {
    catalogoCitaId: number;
    catalogoCita: {
        nombreCita: string;
        precioBase: number;
    } | null;
}

interface TipoCitaCatalogo {
    id: number;
    nombreCita: string;
    precioBase: number;
}

const initialRecibo: CitaRecibo = {
    idRecibo: 0,
    citaId: 0,
    montoNeto: '',
    observaciones: '',
    medioPago: 1,
    idMoneda: 0,
};

const METODOS_PAGO = [
    { id: 1, label: 'Efectivo', Icono: Banknote },
    { id: 2, label: 'Tarjeta', Icono: CreditCard },
    { id: 3, label: 'Transferencia', Icono: Landmark },
] as const;

interface FormProps {
    onSuccess: () => void;
    onCancel?: () => void;
    idCitaRecibo?: number;
    idCita?: number;
    isReadOnly: boolean;
}

const formatMonto = (valor: number) =>
    valor.toLocaleString('es-NI', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

export default function ReciboCitaForm({
    onSuccess,
    onCancel,
    idCita,
    idCitaRecibo,
    isReadOnly,
}: FormProps) {
    const [citaRecibo, setCitaRecibo] = useState<CitaRecibo>(initialRecibo);
    const { error: notifyError, success: notifySuccess, warning: nWarning } = useNotify();
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [monedaSimbolo, setMonedaSimbolo] = useState<string>('');
    const [mostrarConversor, setMostrarConversor] = useState(false);
    const [tasaCambio, setTasaCambio] = useState<string>('36.5');
    const [operacionCambio, setOperacionCambio] = useState<'dividir' | 'multiplicar'>('dividir');
    const [montoRecibido, setMontoRecibido] = useState<string>('');
    const [tiposCita, setTiposCita] = useState<TipoCitaProcesable[]>([]);
    const [tiposCitaSeleccionados, setTiposCitaSeleccionados] = useState<number[]>([]);

    const montoNumerico = useMemo(() => {
        const parsed = Number(citaRecibo.montoNeto);
        return Number.isFinite(parsed) ? parsed : 0;
    }, [citaRecibo.montoNeto]);

    const calcularMontoTipos = (tipos: TipoCitaProcesable[], idsSeleccionados: number[]) =>
        Number(
            tipos
                .filter((tipo) => idsSeleccionados.includes(tipo.catalogoCitaId))
                .reduce((total, tipo) => total + (tipo.catalogoCita?.precioBase ?? 0), 0)
                .toFixed(2)
        );

    const totalBase = useMemo(
        () => calcularMontoTipos(tiposCita, tiposCitaSeleccionados),
        [tiposCita, tiposCitaSeleccionados]
    );

    const diferenciaConBase = useMemo(
        () => Number((montoNumerico - totalBase).toFixed(2)),
        [montoNumerico, totalBase]
    );

    const tasaNumerica = Number(tasaCambio);
    const tasaValida = Number.isFinite(tasaNumerica) && tasaNumerica > 0;
    const montoConvertido = useMemo(() => {
        if (!tasaValida || montoNumerico <= 0) return 0;
        const resultado =
            operacionCambio === 'multiplicar'
                ? montoNumerico * tasaNumerica
                : montoNumerico / tasaNumerica;
        return Number(resultado.toFixed(2));
    }, [montoNumerico, operacionCambio, tasaNumerica, tasaValida]);

    const recibidoNumerico = Number(montoRecibido);
    const vuelto = useMemo(() => {
        if (montoRecibido === '' || !Number.isFinite(recibidoNumerico)) return null;
        return Number((recibidoNumerico - montoNumerico).toFixed(2));
    }, [montoNumerico, montoRecibido, recibidoNumerico]);

    const tiposSeleccionadosList = useMemo(
        () => tiposCita.filter((tipo) => tiposCitaSeleccionados.includes(tipo.catalogoCitaId)),
        [tiposCita, tiposCitaSeleccionados]
    );

    const tiposDisponiblesList = useMemo(
        () => tiposCita.filter((tipo) => !tiposCitaSeleccionados.includes(tipo.catalogoCitaId)),
        [tiposCita, tiposCitaSeleccionados]
    );

    const metodoPagoInfo =
        METODOS_PAGO.find((m) => m.id === citaRecibo.medioPago) ?? METODOS_PAGO[0];

    const simboloDisplay = monedaSimbolo || '';

    useEffect(() => {
        if (idCita) {
            setCitaRecibo((prev) => ({ ...prev, citaId: idCita }));
        }

        const cargarDatos = async () => {
            setIsLoading(true);
            try {
                await Promise.all([
                    idCita ? fetchTiposCita() : Promise.resolve(),
                    idCitaRecibo ? fetchCitaRecibo() : Promise.resolve(),
                ]);
            } finally {
                setIsLoading(false);
            }
        };

        if (idCita || idCitaRecibo) {
            void cargarDatos();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [idCitaRecibo, idCita]);

    const fetchCitaRecibo = async () => {
        try {
            const response = await api.get<CitaRecibo>(`/CitasRecibo/${idCitaRecibo}`);
            const rawData = response.data;

            setCitaRecibo({
                idRecibo: rawData.idRecibo || 0,
                citaId: rawData.citaId || idCita || 0,
                medioPago: rawData.medioPago || 1,
                montoNeto: rawData.montoNeto ?? '',
                observaciones: rawData.observaciones || '',
                idMoneda: rawData.idMoneda || 0,
            });
        } catch {
            notifyError({
                titulo: 'Error al obtener recibo',
                descripcion: 'No se pudo cargar el detalle del pago. Contacte a sistemas.',
            });
        }
    };

    const fetchTiposCita = async () => {
        try {
            if (!idCita) return;
            const [detallesResponse, catalogoResponse] = await Promise.all([
                api.get<TipoCitaProcesable[]>(`/Citas/DetalleTipos/${idCita}`),
                api.get<TipoCitaCatalogo[]>('/CatalogoCita/Vigentes'),
            ]);

            const tiposActuales = detallesResponse.data.filter(
                (tipo): tipo is TipoCitaProcesable & {
                    catalogoCita: NonNullable<TipoCitaProcesable['catalogoCita']>;
                } => tipo.catalogoCita !== null
            );
            const idsSeleccionados = tiposActuales.map((tipo) => tipo.catalogoCitaId);
            const tiposPorId = new Map<number, TipoCitaProcesable>(
                tiposActuales.map((tipo) => [tipo.catalogoCitaId, tipo])
            );

            for (const tipo of catalogoResponse.data) {
                tiposPorId.set(tipo.id, {
                    catalogoCitaId: tipo.id,
                    catalogoCita: {
                        nombreCita: tipo.nombreCita,
                        precioBase: tipo.precioBase,
                    },
                });
            }

            const tipos = Array.from(tiposPorId.values());
            const montoTotal = calcularMontoTipos(tipos, idsSeleccionados);

            setTiposCita(tipos);
            setTiposCitaSeleccionados(idsSeleccionados);
            if (!idCitaRecibo) {
                setCitaRecibo((prev) => ({
                    ...prev,
                    citaId: idCita,
                    montoNeto: montoTotal > 0 ? montoTotal : '',
                }));
            }
        } catch {
            notifyError({
                titulo: 'Error',
                descripcion: 'Ocurrió un error al obtener los tipos de cita y sus precios.',
            });
        }
    };

    const handleTipoCitaChange = (tipoId: number, seleccionado: boolean) => {
        const nuevosIds = seleccionado
            ? [...tiposCitaSeleccionados, tipoId]
            : tiposCitaSeleccionados.filter((id) => id !== tipoId);

        setTiposCitaSeleccionados(nuevosIds);
        setCitaRecibo((prev) => ({
            ...prev,
            montoNeto: calcularMontoTipos(tiposCita, nuevosIds),
        }));
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name === 'montoNeto' && value !== '') {
            const regex = /^\d+(\.\d{0,2})?$/;
            if (!regex.test(value)) {
                return;
            }
        }
        setCitaRecibo((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleMetodoPago = (idMetodo: number) => {
        if (isReadOnly || isSubmitting) return;
        setCitaRecibo((prev) => ({ ...prev, medioPago: idMetodo }));
        if (idMetodo !== 1) {
            setMontoRecibido('');
        }
    };

    const handleCambioMoneda = useCallback((id: number, simbolo: string) => {
        setCitaRecibo((prev) => (prev.idMoneda === id ? prev : { ...prev, idMoneda: id }));
        setMonedaSimbolo((prev) => (prev === simbolo ? prev : simbolo));
    }, []);

    const handleAplicarConversion = () => {
        if (!tasaValida || montoNumerico <= 0) return;
        setCitaRecibo((prev) => ({
            ...prev,
            montoNeto: montoConvertido.toFixed(2),
        }));
        setMostrarConversor(false);
    };

    const handleUsarMontoBase = () => {
        setCitaRecibo((prev) => ({
            ...prev,
            montoNeto: totalBase.toFixed(2),
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isReadOnly || isSubmitting) return;

        if (tiposCitaSeleccionados.length === 0) {
            nWarning({
                titulo: 'Selecciona un servicio',
                descripcion: 'Debes seleccionar al menos un tipo de cita para procesar el cobro.',
            });
            return;
        }

        if (citaRecibo.montoNeto === '' || !Number.isFinite(montoNumerico) || montoNumerico < 0) {
            nWarning({
                titulo: 'Monto inválido',
                descripcion: 'Ingresa un monto válido mayor o igual a 0.',
            });
            return;
        }

        if (!citaRecibo.idMoneda) {
            nWarning({
                titulo: 'Selecciona una moneda',
                descripcion: 'Debes indicar la moneda en la que se realiza el cobro.',
            });
            return;
        }

        if (citaRecibo.medioPago === 1 && vuelto !== null && vuelto < 0) {
            nWarning({
                titulo: 'Monto recibido insuficiente',
                descripcion: 'El efectivo recibido es menor al total a cobrar.',
            });
            return;
        }

        setIsSubmitting(true);
        try {
            const isEdit = Boolean(idCitaRecibo);
            const url = `/CitasRecibo${isEdit ? `/${idCitaRecibo}` : ''}`;
            const method = isEdit ? 'put' : 'post';

            const dataToSend = {
                ...citaRecibo,
                idRecibo: isEdit ? idCitaRecibo : 0,
                montoNeto: Number(montoNumerico.toFixed(2)),
            };

            if (idCita) {
                await api.put(`/Citas/${idCita}/tipos`, tiposCitaSeleccionados);
            }
            await api[method](url, dataToSend);

            notifySuccess({
                titulo: `Cita #${dataToSend.citaId} cobrada`,
                descripcion: `Pago registrado por ${simboloDisplay ? `${simboloDisplay} ` : ''}${formatMonto(dataToSend.montoNeto)} (${metodoPagoInfo.label}).`,
            });
            onSuccess();
        } catch (err) {
            console.error(err);
            notifyError({
                titulo: 'Error al procesar el cobro',
                descripcion: 'Ocurrió un error al guardar el recibo. Intente nuevamente.',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Vista compacta de solo lectura (Comprobante de pago)
    if (isReadOnly) {
        const IconoMetodo = metodoPagoInfo.Icono;
        return (
            <div className="relative space-y-4 p-4">
                <LoadingDental isLoading={isLoading} />

                {/* Mantiene sincronizado el símbolo de moneda sin renderizar el selector completo */}
                <div className="hidden" aria-hidden="true">
                    <MonedaComboBox
                        value={citaRecibo.idMoneda}
                        onChange={handleCambioMoneda}
                        isReadOnly={true}
                    />
                </div>

                {/* Total cobrado */}
                <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                                Total Cobrado
                            </span>
                            <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                                {simboloDisplay && (
                                    <span className="mr-1 text-lg font-bold text-emerald-700">
                                        {simboloDisplay}
                                    </span>
                                )}
                                {formatMonto(montoNumerico)}
                            </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
                            <IconoMetodo className="h-3.5 w-3.5" />
                            {metodoPagoInfo.label}
                        </span>
                    </div>
                    {citaRecibo.idRecibo > 0 && (
                        <div className="mt-3 flex items-center gap-1.5 border-t border-emerald-100 pt-2.5 text-xs text-slate-500">
                            <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Recibo #{citaRecibo.idRecibo}</span>
                        </div>
                    )}
                </div>

                {/* Servicios cobrados */}
                {tiposSeleccionadosList.length > 0 && (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Servicios ({tiposSeleccionadosList.length})
                            </span>
                        </div>
                        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                            {tiposSeleccionadosList.map((tipo) => (
                                <li
                                    key={tipo.catalogoCitaId}
                                    className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                                >
                                    <span className="font-medium text-slate-700">
                                        {tipo.catalogoCita?.nombreCita ?? 'Servicio'}
                                    </span>
                                    <span className="font-semibold text-slate-600 tabular-nums">
                                        {simboloDisplay ? `${simboloDisplay} ` : ''}
                                        {formatMonto(Number(tipo.catalogoCita?.precioBase ?? 0))}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        {diferenciaConBase !== 0 && totalBase > 0 && (
                            <div className="flex items-center justify-between px-1 text-xs text-slate-500">
                                <span>Subtotal base</span>
                                <span className="tabular-nums">
                                    {simboloDisplay ? `${simboloDisplay} ` : ''}
                                    {formatMonto(totalBase)}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {/* Observaciones del recibo */}
                {citaRecibo.observaciones.trim() !== '' && (
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Notas del pago
                        </span>
                        <p className="mt-1 text-sm leading-relaxed text-slate-700">
                            {citaRecibo.observaciones}
                        </p>
                    </div>
                )}
            </div>
        );
    }

    // Vista interactiva de cobro
    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <LoadingDental isLoading={isLoading} />

            {/* Sección 1: Servicios a cobrar */}
            {tiposCita.length > 0 && (
                <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <label className="text-sm font-bold text-slate-800">
                            Servicios a cobrar
                        </label>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200">
                            {tiposSeleccionadosList.length}{' '}
                            {tiposSeleccionadosList.length === 1 ? 'servicio' : 'servicios'}
                        </span>
                    </div>

                    <fieldset disabled={isLoading || isSubmitting} className="space-y-3">
                        {/* Selector para agregar */}
                        {tiposDisponiblesList.length > 0 && (
                            <div className="relative">
                                <Plus className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <select
                                    className="w-full appearance-none rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    defaultValue=""
                                    onChange={(e) => {
                                        const selectedId = Number(e.target.value);
                                        if (selectedId) {
                                            handleTipoCitaChange(selectedId, true);
                                            e.target.value = '';
                                        }
                                    }}
                                >
                                    <option value="" disabled>
                                        Agregar servicio al cobro...
                                    </option>
                                    {tiposDisponiblesList.map((tipo) => (
                                        <option key={tipo.catalogoCitaId} value={tipo.catalogoCitaId}>
                                            {tipo.catalogoCita?.nombreCita ?? 'Tipo de cita'} —{' '}
                                            {formatMonto(Number(tipo.catalogoCita?.precioBase ?? 0))}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Lista de servicios seleccionados */}
                        <div className="space-y-2">
                            {tiposSeleccionadosList.map((tipo) => (
                                <div
                                    key={tipo.catalogoCitaId}
                                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm"
                                >
                                    <span className="font-medium text-slate-800">
                                        {tipo.catalogoCita?.nombreCita ?? 'Tipo de cita'}
                                    </span>

                                    <div className="flex items-center gap-3 flex-shrink-0">
                                        <span className="font-semibold text-slate-700 tabular-nums">
                                            {formatMonto(Number(tipo.catalogoCita?.precioBase ?? 0))}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleTipoCitaChange(tipo.catalogoCitaId, false)
                                            }
                                            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                            title="Quitar servicio"
                                            aria-label={`Quitar ${tipo.catalogoCita?.nombreCita ?? 'servicio'}`}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}

                            {tiposSeleccionadosList.length === 0 && (
                                <p className="rounded-lg border border-dashed border-slate-300 bg-white py-4 text-center text-sm text-slate-500">
                                    Agrega al menos un servicio para calcular el cobro.
                                </p>
                            )}
                        </div>

                        {/* Subtotal sugerido */}
                        {tiposSeleccionadosList.length > 0 && (
                            <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-sm">
                                <span className="font-medium text-slate-600">Total sugerido (base)</span>
                                <span className="font-bold text-slate-900 tabular-nums">
                                    {simboloDisplay ? `${simboloDisplay} ` : ''}
                                    {formatMonto(totalBase)}
                                </span>
                            </div>
                        )}
                    </fieldset>
                </section>
            )}

            {/* Sección 2: Moneda y Monto a cobrar */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-1">
                    <MonedaComboBox
                        value={citaRecibo.idMoneda}
                        onChange={handleCambioMoneda}
                        isReadOnly={isLoading || isSubmitting}
                    />
                </div>

                <div className="relative sm:col-span-2">
                    <label className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
                        <span>
                            Total a cobrar <span className="text-red-500">*</span>
                        </span>
                        {tiposSeleccionadosList.length > 0 && diferenciaConBase !== 0 && (
                            <button
                                type="button"
                                onClick={handleUsarMontoBase}
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                            >
                                <RotateCcw className="h-3 w-3" />
                                Usar base ({formatMonto(totalBase)})
                            </button>
                        )}
                    </label>

                    <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                            {simboloDisplay && (
                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                                    {simboloDisplay}
                                </span>
                            )}
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                name="montoNeto"
                                value={citaRecibo.montoNeto}
                                onChange={handleChange}
                                disabled={isLoading || isSubmitting}
                                className={`w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 text-base font-bold text-slate-900 tabular-nums outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
                                    simboloDisplay ? 'pl-10' : 'pl-3'
                                }`}
                                placeholder="0.00"
                                required
                            />
                        </div>

                        <button
                            type="button"
                            onClick={() => setMostrarConversor((prev) => !prev)}
                            className={`inline-flex h-[42px] items-center justify-center rounded-lg border px-3 transition ${
                                mostrarConversor
                                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                                    : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                            title="Conversor de divisa"
                            aria-label="Abrir conversor de divisa"
                        >
                            <ArrowLeftRight className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Indicador de ajuste / descuento respecto al total base */}
                    {tiposSeleccionadosList.length > 0 && diferenciaConBase !== 0 && (
                        <p
                            className={`mt-1.5 text-xs font-medium ${
                                diferenciaConBase < 0 ? 'text-amber-700' : 'text-blue-700'
                            }`}
                        >
                            {diferenciaConBase < 0 ? 'Descuento' : 'Cargo adicional'}:{' '}
                            <span className="font-bold tabular-nums">
                                {diferenciaConBase > 0 ? '+' : ''}
                                {simboloDisplay ? `${simboloDisplay} ` : ''}
                                {formatMonto(diferenciaConBase)}
                            </span>
                        </p>
                    )}

                    {/* Popover conversor de divisa */}
                    {mostrarConversor && (
                        <div className="absolute right-0 top-full z-20 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                                <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                                    <ArrowLeftRight className="h-4 w-4 text-blue-600" />
                                    Conversor de cambio
                                </h4>
                                <button
                                    type="button"
                                    onClick={() => setMostrarConversor(false)}
                                    className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                    aria-label="Cerrar conversor"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="space-y-3">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-600">
                                        Tasa de cambio
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        value={tasaCambio}
                                        onChange={(e) => setTasaCambio(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm tabular-nums outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                                    <button
                                        type="button"
                                        onClick={() => setOperacionCambio('dividir')}
                                        className={`rounded-md py-1.5 text-xs font-semibold transition ${
                                            operacionCambio === 'dividir'
                                                ? 'bg-white text-blue-700 shadow-sm'
                                                : 'text-slate-600 hover:text-slate-800'
                                        }`}
                                    >
                                        Dividir (÷)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setOperacionCambio('multiplicar')}
                                        className={`rounded-md py-1.5 text-xs font-semibold transition ${
                                            operacionCambio === 'multiplicar'
                                                ? 'bg-white text-blue-700 shadow-sm'
                                                : 'text-slate-600 hover:text-slate-800'
                                        }`}
                                    >
                                        Multiplicar (×)
                                    </button>
                                </div>

                                <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
                                    <div className="flex justify-between text-xs text-slate-500">
                                        <span>Monto actual</span>
                                        <span className="tabular-nums">{formatMonto(montoNumerico)}</span>
                                    </div>
                                    <div className="mt-1 flex items-center justify-between font-bold text-emerald-700">
                                        <span>Resultado</span>
                                        <span className="text-base tabular-nums">
                                            {tasaValida ? formatMonto(montoConvertido) : '—'}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    disabled={!tasaValida || montoNumerico <= 0}
                                    onClick={handleAplicarConversion}
                                    className="w-full rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Aplicar monto convertido
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* Sección 3: Método de pago */}
            <section className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-700">Método de pago</h3>
                <div className="grid grid-cols-3 gap-3">
                    {METODOS_PAGO.map(({ id, label, Icono }) => {
                        const esActivo = citaRecibo.medioPago === id;
                        return (
                            <button
                                type="button"
                                key={id}
                                disabled={isLoading || isSubmitting}
                                onClick={() => handleMetodoPago(id)}
                                className={`relative flex flex-col items-center justify-center rounded-xl border-2 px-2 py-3.5 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                                    esActivo
                                        ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                                        : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-slate-50'
                                }`}
                            >
                                {esActivo && (
                                    <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-white">
                                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                                    </span>
                                )}
                                <Icono
                                    className="mb-1.5 h-6 w-6"
                                    strokeWidth={esActivo ? 2.25 : 1.75}
                                />
                                <span className="text-xs font-bold sm:text-sm">{label}</span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* Calculadora de vuelto (solo Efectivo) */}
            {citaRecibo.medioPago === 1 && montoNumerico > 0 && (
                <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                            <Calculator className="h-3.5 w-3.5 text-slate-500" />
                            Cálculo de cambio (opcional)
                        </span>
                        <button
                            type="button"
                            onClick={() => setMontoRecibido(montoNumerico.toFixed(2))}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                            Monto exacto
                        </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-center">
                        <div className="relative">
                            {simboloDisplay && (
                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                                    {simboloDisplay}
                                </span>
                            )}
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={montoRecibido}
                                onChange={(e) => setMontoRecibido(e.target.value)}
                                placeholder="Efectivo recibido..."
                                className={`w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 text-sm font-semibold text-slate-800 tabular-nums outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
                                    simboloDisplay ? 'pl-9' : 'pl-3'
                                }`}
                            />
                        </div>

                        {vuelto !== null ? (
                            <div
                                className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-bold tabular-nums ${
                                    vuelto >= 0
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-red-100 text-red-700'
                                }`}
                            >
                                <span>{vuelto >= 0 ? 'Vuelto:' : 'Falta:'}</span>
                                <span>
                                    {simboloDisplay ? `${simboloDisplay} ` : ''}
                                    {formatMonto(Math.abs(vuelto))}
                                </span>
                            </div>
                        ) : (
                            <span className="text-xs text-slate-500">
                                Ingresa con cuánto paga el paciente para calcular el vuelto.
                            </span>
                        )}
                    </div>
                </section>
            )}

            {/* Sección 4: Observaciones */}
            <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Observaciones <span className="font-normal text-slate-400">(opcional)</span>
                </label>
                <textarea
                    rows={2}
                    placeholder="Añade notas sobre el pago, referencia de transferencia, etc."
                    name="observaciones"
                    value={citaRecibo.observaciones}
                    onChange={handleChange}
                    disabled={isLoading || isSubmitting}
                    className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
            </div>

            {/* Footer de acciones */}
            {Number(idCita) > 0 && (
                <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    {onCancel ? (
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={isSubmitting}
                            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            Volver al detalle
                        </button>
                    ) : (
                        <div />
                    )}

                    <button
                        type="submit"
                        disabled={isLoading || isSubmitting || tiposSeleccionadosList.length === 0}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Procesando cobro...
                            </>
                        ) : (
                            <>
                                <Check className="h-4 w-4" />
                                {idCitaRecibo ? 'Actualizar cobro' : 'Confirmar cobro'}
                                {montoNumerico > 0 && (
                                    <span className="ml-0.5 rounded bg-emerald-700/60 px-1.5 py-0.5 text-xs tabular-nums">
                                        {simboloDisplay ? `${simboloDisplay} ` : ''}
                                        {formatMonto(montoNumerico)}
                                    </span>
                                )}
                            </>
                        )}
                    </button>
                </div>
            )}
        </form>
    );
}
