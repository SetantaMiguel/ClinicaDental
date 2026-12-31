import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AxiosError } from 'axios';
import dayjs from 'dayjs';
import {
  AlertCircle,
  Archive,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Link2,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  SlidersHorizontal,
  User,
  UserX,
} from 'lucide-react';
import api from '../api/axiosConfig';
import { useNotify } from '../components/Context/NotifyContext';
import Modal from '../components/common/Modal';
import PacienteComboBox from '../components/CombosBox/PacienteComboBox';
import type {
  WhatsAppConfiguracion,
  WhatsAppConversacion,
  WhatsAppEstadoConversacion,
  WhatsAppMensaje,
  WhatsAppResumen,
} from '../types';

function formatFechaLista(fechaIso: string) {
  const d = dayjs(fechaIso);
  if (d.isSame(dayjs(), 'day')) return d.format('HH:mm');
  if (d.isSame(dayjs().subtract(1, 'day'), 'day')) return 'Ayer';
  return d.format('DD/MM/YY');
}

function renderEstadoEnvio(estado: string) {
  switch (estado) {
    case 'leido':
      return <CheckCheck size={14} className="text-sky-500" />;
    case 'entregado':
      return <CheckCheck size={14} className="text-slate-400" />;
    case 'enviado':
      return <Check size={14} className="text-slate-400" />;
    case 'fallido':
      return <AlertCircle size={14} className="text-red-500" />;
    case 'pendiente':
      return <Clock size={14} className="text-amber-500" />;
    default:
      return null;
  }
}

export default function WhatsAppChats() {
  const { success, error } = useNotify();

  const [configuraciones, setConfiguraciones] = useState<WhatsAppConfiguracion[]>([]);
  const [resumen, setResumen] = useState<WhatsAppResumen | null>(null);
  const [conversaciones, setConversaciones] = useState<WhatsAppConversacion[]>([]);
  const [conversacionActiva, setConversacionActiva] = useState<WhatsAppConversacion | null>(null);
  const [mensajes, setMensajes] = useState<WhatsAppMensaje[]>([]);

  const [filtroConfigId, setFiltroConfigId] = useState<string>('');
  const [filtroSistema, setFiltroSistema] = useState<string>('');
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [soloNoLeidos, setSoloNoLeidos] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const [isLoadingLista, setIsLoadingLista] = useState(false);
  const [isLoadingMensajes, setIsLoadingMensajes] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [textoMensaje, setTextoMensaje] = useState('');

  const [isNuevoChatOpen, setIsNuevoChatOpen] = useState(false);
  const [nuevoChatConfigId, setNuevoChatConfigId] = useState<string>('');
  const [nuevoChatTelefono, setNuevoChatTelefono] = useState('');
  const [nuevoChatNombre, setNuevoChatNombre] = useState('');
  const [nuevoChatPacienteId, setNuevoChatPacienteId] = useState<number>(0);
  const [nuevoChatPacienteNombre, setNuevoChatPacienteNombre] = useState('');
  const [nuevoChatMensaje, setNuevoChatMensaje] = useState('');
  const [isCreandoChat, setIsCreandoChat] = useState(false);

  const [isVincularOpen, setIsVincularOpen] = useState(false);
  const [vincularPacienteId, setVincularPacienteId] = useState<number>(0);
  const [vincularPacienteNombre, setVincularPacienteNombre] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const sistemasUnicos = useMemo(() => {
    const set = new Set(configuraciones.map((c) => c.codigoSistema));
    return Array.from(set).sort();
  }, [configuraciones]);

  const lineasActivas = useMemo(
    () => configuraciones.filter((c) => c.activo),
    [configuraciones]
  );

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const cargarConfiguraciones = useCallback(async () => {
    try {
      const response = await api.get<WhatsAppConfiguracion[]>('/WhatsApp/configuraciones');
      setConfiguraciones(response.data ?? []);
    } catch {
      error({ titulo: 'Error', descripcion: 'No se pudieron cargar las líneas de WhatsApp.' });
    }
  }, [error]);

  const cargarResumen = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      if (filtroConfigId) params.configuracionId = filtroConfigId;
      if (filtroSistema) params.codigoSistema = filtroSistema;
      const response = await api.get<WhatsAppResumen>('/WhatsApp/resumen', { params });
      setResumen(response.data);
    } catch {
      // Silencioso para no interrumpir el flujo
    }
  }, [filtroConfigId, filtroSistema]);

  const cargarConversaciones = useCallback(
    async (silencioso = false) => {
      if (!silencioso) setIsLoadingLista(true);
      try {
        const params: Record<string, string | number | boolean> = {
          pageNumber: 1,
          pageSize: 50,
          soloNoLeidos,
        };
        if (filtroConfigId) params.configuracionId = Number(filtroConfigId);
        if (filtroSistema) params.codigoSistema = filtroSistema;
        if (filtroEstado && filtroEstado !== 'todos') params.estado = filtroEstado;
        if (busqueda.trim()) params.busqueda = busqueda.trim();

        const response = await api.get<{ data: WhatsAppConversacion[] }>('/WhatsApp/conversaciones', { params });
        const lista = response.data?.data ?? [];
        setConversaciones(lista);

        setConversacionActiva((actual) => {
          if (!actual) return null;
          const actualizada = lista.find((c) => c.id === actual.id);
          return actualizada ?? actual;
        });
      } catch {
        if (!silencioso) {
          error({ titulo: 'Error', descripcion: 'No se pudieron cargar los chats de WhatsApp.' });
        }
      } finally {
        if (!silencioso) setIsLoadingLista(false);
      }
    },
    [busqueda, error, filtroConfigId, filtroEstado, filtroSistema, soloNoLeidos]
  );

  const cargarMensajes = useCallback(
    async (conversacionId: number, silencioso = false) => {
      if (!silencioso) setIsLoadingMensajes(true);
      try {
        const response = await api.get<WhatsAppMensaje[]>(`/WhatsApp/conversaciones/${conversacionId}/mensajes`, {
          params: { limit: 150 },
        });
        setMensajes(response.data ?? []);
        if (!silencioso) {
          setTimeout(scrollToBottom, 50);
        }
      } catch {
        if (!silencioso) {
          error({ titulo: 'Error', descripcion: 'No se pudieron cargar los mensajes.' });
        }
      } finally {
        if (!silencioso) setIsLoadingMensajes(false);
      }
    },
    [error, scrollToBottom]
  );

  useEffect(() => {
    cargarConfiguraciones();
  }, [cargarConfiguraciones]);

  useEffect(() => {
    cargarResumen();
    const timer = setTimeout(() => {
      cargarConversaciones();
    }, 250);
    return () => clearTimeout(timer);
  }, [cargarConversaciones, cargarResumen]);

  useEffect(() => {
    const interval = setInterval(() => {
      cargarConversaciones(true);
      cargarResumen();
      if (conversacionActiva) {
        cargarMensajes(conversacionActiva.id, true);
      }
    }, 8000);
    return () => clearInterval(interval);
  }, [cargarConversaciones, cargarMensajes, cargarResumen, conversacionActiva]);

  const seleccionarConversacion = async (conv: WhatsAppConversacion) => {
    setConversacionActiva(conv);
    await cargarMensajes(conv.id);

    if (conv.mensajesNoLeidos > 0) {
      try {
        await api.patch(`/WhatsApp/conversaciones/${conv.id}/leer`);
        setConversaciones((prev) =>
          prev.map((item) => (item.id === conv.id ? { ...item, mensajesNoLeidos: 0 } : item))
        );
        setConversacionActiva((prev) => (prev && prev.id === conv.id ? { ...prev, mensajesNoLeidos: 0 } : prev));
        cargarResumen();
      } catch {
        // Ignorar fallo de lectura
      }
    }
  };

  const handleEnviarMensaje = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversacionActiva || !textoMensaje.trim() || isSending) return;

    const contenido = textoMensaje.trim();
    setIsSending(true);
    try {
      const response = await api.post<WhatsAppMensaje>(
        `/WhatsApp/conversaciones/${conversacionActiva.id}/mensajes`,
        { contenido, tipoMensaje: 'text' }
      );
      const nuevo = response.data;
      setMensajes((prev) => [...prev, nuevo]);
      setTextoMensaje('');
      setTimeout(scrollToBottom, 50);

      if (nuevo.estadoEnvio === 'fallido') {
        error({
          titulo: 'No enviado por proveedor',
          descripcion: nuevo.errorDetalle || 'El mensaje quedó registrado como fallido.',
        });
      }

      cargarConversaciones(true);
    } catch (err) {
      const msg = (err as AxiosError<{ message?: string }>).response?.data?.message;
      error({ titulo: 'Error al enviar', descripcion: msg || 'No se pudo enviar el mensaje.' });
    } finally {
      setIsSending(false);
    }
  };

  const handleCambiarEstado = async (nuevoEstado: WhatsAppEstadoConversacion) => {
    if (!conversacionActiva) return;
    try {
      const response = await api.patch<WhatsAppConversacion>(
        `/WhatsApp/conversaciones/${conversacionActiva.id}/estado`,
        { estado: nuevoEstado }
      );
      setConversacionActiva(response.data);
      setConversaciones((prev) =>
        prev.map((item) => (item.id === response.data.id ? response.data : item))
      );
      cargarResumen();
      success({ titulo: 'Estado actualizado', descripcion: `Conversación marcada como ${nuevoEstado}.` });
    } catch {
      error({ titulo: 'Error', descripcion: 'No se pudo cambiar el estado de la conversación.' });
    }
  };

  const handleAbrirNuevoChat = () => {
    const predeterminada = lineasActivas.find((c) => c.esPredeterminado) ?? lineasActivas[0];
    setNuevoChatConfigId(predeterminada ? String(predeterminada.id) : '');
    setNuevoChatTelefono('');
    setNuevoChatNombre('');
    setNuevoChatPacienteId(0);
    setNuevoChatPacienteNombre('');
    setNuevoChatMensaje('');
    setIsNuevoChatOpen(true);
  };

  const handleCrearChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoChatTelefono.trim()) {
      error({ titulo: 'Validación', descripcion: 'Ingresa el número de teléfono del contacto.' });
      return;
    }

    setIsCreandoChat(true);
    try {
      const response = await api.post<WhatsAppConversacion>('/WhatsApp/conversaciones', {
        configuracionId: nuevoChatConfigId ? Number(nuevoChatConfigId) : undefined,
        contactoTelefono: nuevoChatTelefono.trim(),
        contactoNombre: nuevoChatNombre.trim() || nuevoChatPacienteNombre || undefined,
        pacienteId: nuevoChatPacienteId > 0 ? nuevoChatPacienteId : undefined,
        mensajeInicial: nuevoChatMensaje.trim() || undefined,
      });

      setIsNuevoChatOpen(false);
      await cargarConversaciones(true);
      await cargarResumen();
      await seleccionarConversacion(response.data);
      success({ titulo: 'Chat iniciado', descripcion: 'La conversación está lista.' });
    } catch (err) {
      const msg = (err as AxiosError<{ message?: string }>).response?.data?.message;
      error({ titulo: 'Error', descripcion: msg || 'No se pudo crear la conversación.' });
    } finally {
      setIsCreandoChat(false);
    }
  };

  const handleVincularPaciente = async () => {
    if (!conversacionActiva) return;
    try {
      const response = await api.patch<WhatsAppConversacion>(
        `/WhatsApp/conversaciones/${conversacionActiva.id}/paciente`,
        { pacienteId: vincularPacienteId > 0 ? vincularPacienteId : null }
      );
      setConversacionActiva(response.data);
      setConversaciones((prev) =>
        prev.map((item) => (item.id === response.data.id ? response.data : item))
      );
      setIsVincularOpen(false);
      success({
        titulo: 'Paciente actualizado',
        descripcion: vincularPacienteId > 0 ? 'Chat vinculado al paciente.' : 'Paciente desvinculado del chat.',
      });
    } catch {
      error({ titulo: 'Error', descripcion: 'No se pudo actualizar el paciente vinculado.' });
    }
  };

  const handlePacienteNuevoChat = useCallback((id: number, nombre: string) => {
    setNuevoChatPacienteId(id);
    setNuevoChatPacienteNombre(nombre);
    if (nombre && !nuevoChatNombre) {
      setNuevoChatNombre(nombre);
    }
  }, [nuevoChatNombre]);

  const handlePacienteVincular = useCallback((id: number, nombre: string) => {
    setVincularPacienteId(id);
    setVincularPacienteNombre(nombre);
  }, []);

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col gap-4">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800">
            <MessageCircle className="text-emerald-600" size={26} />
            Chats de WhatsApp
          </h1>
          <p className="text-sm text-slate-500">
            Bandeja unificada multi-sistema y multi-número configurada desde base de datos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/whatsapp/configuracion"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <SlidersHorizontal size={16} />
            Configurar líneas
          </Link>
          <button
            type="button"
            onClick={handleAbrirNuevoChat}
            disabled={lineasActivas.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} />
            Nuevo chat
          </button>
        </div>
      </div>

      {/* Resumen compacto */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5">
          <span className="text-xs font-medium text-slate-500">Líneas activas</span>
          <p className="text-lg font-bold text-slate-800">
            {resumen?.configuracionesActivas ?? 0}{' '}
            <span className="text-xs font-normal text-slate-400">/ {resumen?.totalConfiguraciones ?? 0}</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5">
          <span className="text-xs font-medium text-slate-500">Conversaciones</span>
          <p className="text-lg font-bold text-slate-800">{resumen?.totalConversaciones ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5">
          <span className="text-xs font-medium text-slate-500">Abiertas</span>
          <p className="text-lg font-bold text-blue-600">{resumen?.conversacionesAbiertas ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5">
          <span className="text-xs font-medium text-slate-500">Sin leer</span>
          <p className="text-lg font-bold text-emerald-600">{resumen?.totalMensajesNoLeidos ?? 0}</p>
        </div>
      </div>

      {configuraciones.length === 0 && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span>
            Aún no hay líneas de WhatsApp configuradas en base de datos. Agrega tu número y credenciales para recibir y enviar mensajes.
          </span>
          <Link
            to="/whatsapp/configuracion"
            className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Configurar ahora
          </Link>
        </div>
      )}

      {/* Contenedor principal split-pane */}
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Lista izquierda */}
        <section className="flex w-full flex-col border-r border-slate-200 md:w-96 md:shrink-0">
          <div className="space-y-2 border-b border-slate-200 bg-slate-50 p-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar contacto, teléfono o mensaje..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={filtroSistema}
                onChange={(e) => {
                  setFiltroSistema(e.target.value);
                  setFiltroConfigId('');
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="">Todos los sistemas</option>
                {sistemasUnicos.map((sys) => (
                  <option key={sys} value={sys}>
                    {sys}
                  </option>
                ))}
              </select>

              <select
                value={filtroConfigId}
                onChange={(e) => setFiltroConfigId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="">Todos los números</option>
                {configuraciones
                  .filter((c) => !filtroSistema || c.codigoSistema === filtroSistema)
                  .map((cfg) => (
                    <option key={cfg.id} value={cfg.id}>
                      {cfg.nombreCanal} ({cfg.numeroTelefono}){cfg.activo ? '' : ' [Inactivo]'}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-2">
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="todos">Estado: Todos</option>
                <option value="abierto">Abiertos</option>
                <option value="resuelto">Resueltos</option>
                <option value="archivado">Archivados</option>
              </select>

              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={soloNoLeidos}
                  onChange={(e) => setSoloNoLeidos(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Solo no leídos
              </label>

              <button
                type="button"
                title="Actualizar lista"
                onClick={() => {
                  cargarConversaciones();
                  cargarResumen();
                }}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
              >
                <RefreshCw size={14} className={isLoadingLista ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {isLoadingLista && conversaciones.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-400">Cargando conversaciones...</div>
            ) : conversaciones.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-400">
                No hay conversaciones para los filtros seleccionados.
              </div>
            ) : (
              conversaciones.map((conv) => {
                const isSelected = conversacionActiva?.id === conv.id;
                const titulo = conv.pacienteNombre || conv.contactoNombre || conv.contactoTelefono;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => seleccionarConversacion(conv)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition ${
                      isSelected ? 'bg-emerald-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
                      {titulo.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-800">{titulo}</p>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatFechaLista(conv.ultimoMensajeFecha)}
                        </span>
                      </div>

                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {conv.ultimaDireccion === 'saliente' ? 'Tú: ' : ''}
                        {conv.ultimoMensaje || 'Sin mensajes'}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1">
                        <span className="truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {conv.codigoSistema} · {conv.nombreCanal}
                        </span>
                        <div className="flex items-center gap-1">
                          {!conv.configuracionActiva && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                              Línea inactiva
                            </span>
                          )}
                          {conv.mensajesNoLeidos > 0 && (
                            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {conv.mensajesNoLeidos}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Panel derecho (hilo de mensajes) */}
        <section className="hidden min-w-0 flex-1 flex-col md:flex">
          {!conversacionActiva ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-slate-50 p-6 text-center text-slate-400">
              <MessageCircle size={48} className="text-slate-300" />
              <p className="text-base font-medium text-slate-600">Selecciona una conversación</p>
              <p className="max-w-sm text-sm">
                Puedes visualizar y responder mensajes de cualquier línea activa registrada en la base de datos.
              </p>
            </div>
          ) : (
            <>
              {/* Cabecera del chat */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
                    {(conversacionActiva.pacienteNombre || conversacionActiva.contactoNombre || conversacionActiva.contactoTelefono)
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-slate-800">
                        {conversacionActiva.pacienteNombre || conversacionActiva.contactoNombre || conversacionActiva.contactoTelefono}
                      </h2>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {conversacionActiva.codigoSistema}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      +{conversacionActiva.contactoTelefono} · Línea: {conversacionActiva.nombreCanal} (+{conversacionActiva.numeroEmpresa})
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setVincularPacienteId(conversacionActiva.pacienteId ?? 0);
                      setVincularPacienteNombre(conversacionActiva.pacienteNombre ?? '');
                      setIsVincularOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {conversacionActiva.pacienteId ? <User size={14} className="text-blue-600" /> : <Link2 size={14} />}
                    {conversacionActiva.pacienteId ? 'Cambiar paciente' : 'Vincular paciente'}
                  </button>

                  {conversacionActiva.estado !== 'resuelto' && (
                    <button
                      type="button"
                      onClick={() => handleCambiarEstado('resuelto')}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                    >
                      <CheckCircle2 size={14} />
                      Resolver
                    </button>
                  )}

                  {conversacionActiva.estado !== 'abierto' && (
                    <button
                      type="button"
                      onClick={() => handleCambiarEstado('abierto')}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                    >
                      Reabrir
                    </button>
                  )}

                  {conversacionActiva.estado !== 'archivado' && (
                    <button
                      type="button"
                      onClick={() => handleCambiarEstado('archivado')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      <Archive size={14} />
                      Archivar
                    </button>
                  )}
                </div>
              </div>

              {!conversacionActiva.configuracionActiva && (
                <div className="border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800">
                  Esta conversación pertenece a una línea desactivada (por ejemplo, un número anterior de la empresa). Se conserva como historial.
                </div>
              )}

              {/* Mensajes */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-[#efeae2] p-5">
                {isLoadingMensajes ? (
                  <div className="text-center text-sm text-slate-500">Cargando mensajes...</div>
                ) : mensajes.length === 0 ? (
                  <div className="text-center text-sm text-slate-500">Aún no hay mensajes en esta conversación.</div>
                ) : (
                  mensajes.map((msg) => {
                    const esSaliente = msg.direccion === 'saliente';
                    return (
                      <div key={msg.id} className={`flex ${esSaliente ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2 shadow-sm ${
                            esSaliente ? 'rounded-tr-sm bg-[#d9fdd3] text-slate-800' : 'rounded-tl-sm bg-white text-slate-800'
                          }`}
                        >
                          {!esSaliente && msg.remitenteNombre && (
                            <p className="mb-0.5 text-[11px] font-semibold text-emerald-700">{msg.remitenteNombre}</p>
                          )}
                          <p className="whitespace-pre-wrap break-words text-sm">{msg.contenido}</p>

                          {msg.mediaUrl && (
                            <a
                              href={msg.mediaUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 block text-xs font-medium text-blue-600 underline"
                            >
                              {msg.mediaNombreArchivo || 'Ver adjunto'}
                            </a>
                          )}

                          {msg.errorDetalle && (
                            <p className="mt-1 rounded bg-red-50 px-2 py-1 text-[11px] text-red-700">
                              {msg.errorDetalle}
                            </p>
                          )}

                          <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] text-slate-500">
                            {esSaliente && msg.enviadoPorUsuario && <span>{msg.enviadoPorUsuario} ·</span>}
                            <span>{dayjs(msg.fechaMensaje).format('DD/MM HH:mm')}</span>
                            {esSaliente && renderEstadoEnvio(msg.estadoEnvio)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <form onSubmit={handleEnviarMensaje} className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 p-3">
                <input
                  type="text"
                  value={textoMensaje}
                  onChange={(e) => setTextoMensaje(e.target.value)}
                  disabled={isSending || !conversacionActiva.configuracionActiva}
                  placeholder={
                    conversacionActiva.configuracionActiva
                      ? 'Escribe un mensaje para responder...'
                      : 'Línea desactivada (solo lectura)'
                  }
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-100"
                />
                <button
                  type="submit"
                  disabled={isSending || !textoMensaje.trim() || !conversacionActiva.configuracionActiva}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send size={16} />
                  Enviar
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      {/* Modal Nuevo Chat */}
      <Modal isOpen={isNuevoChatOpen} onClose={() => setIsNuevoChatOpen(false)}>
        <form onSubmit={handleCrearChat} className="flex w-full min-w-80 flex-col gap-4 p-5 sm:min-w-[440px]">
          <h2 className="border-b border-slate-200 pb-3 text-lg font-bold text-slate-800">Nuevo chat de WhatsApp</h2>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Línea de envío (BD)</label>
            <select
              required
              value={nuevoChatConfigId}
              onChange={(e) => setNuevoChatConfigId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
            >
              {lineasActivas.map((cfg) => (
                <option key={cfg.id} value={cfg.id}>
                  {cfg.codigoSistema} — {cfg.nombreCanal} (+{cfg.numeroTelefono})
                  {cfg.esPredeterminado ? ' [Predeterminada]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Teléfono del contacto <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              value={nuevoChatTelefono}
              onChange={(e) => setNuevoChatTelefono(e.target.value)}
              placeholder="Ej: 50588887777"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Nombre del contacto</label>
            <input
              type="text"
              value={nuevoChatNombre}
              onChange={(e) => setNuevoChatNombre(e.target.value)}
              placeholder="Nombre visible en la bandeja"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <PacienteComboBox
            value={nuevoChatPacienteId}
            valueText={nuevoChatPacienteNombre}
            onChange={handlePacienteNuevoChat}
          />

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Mensaje inicial (opcional)</label>
            <textarea
              rows={3}
              value={nuevoChatMensaje}
              onChange={(e) => setNuevoChatMensaje(e.target.value)}
              placeholder="Hola, te escribimos de la clínica..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsNuevoChatOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isCreandoChat}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {isCreandoChat ? 'Creando...' : 'Iniciar chat'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Vincular Paciente */}
      <Modal isOpen={isVincularOpen} onClose={() => setIsVincularOpen(false)}>
        <div className="flex w-full min-w-80 flex-col gap-4 p-5 sm:min-w-[420px]">
          <h2 className="border-b border-slate-200 pb-3 text-lg font-bold text-slate-800">Vincular paciente al chat</h2>
          <PacienteComboBox
            value={vincularPacienteId}
            valueText={vincularPacienteNombre}
            onChange={handlePacienteVincular}
          />
          <div className="flex justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setVincularPacienteId(0);
                setVincularPacienteNombre('');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              <UserX size={14} />
              Quitar vínculo
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsVincularOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleVincularPaciente}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
