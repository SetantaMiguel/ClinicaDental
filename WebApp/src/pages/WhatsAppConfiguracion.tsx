import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AxiosError } from 'axios';
import {
  Activity,
  Copy,
  MessageCircle,
  Pencil,
  Plus,
  Power,
  Star,
  Trash2,
} from 'lucide-react';
import api from '../api/axiosConfig';
import { useNotify } from '../components/Context/NotifyContext';
import { useConfirm } from '../components/Context/ConfirmProvider';
import Modal from '../components/common/Modal';
import type {
  GuardarWhatsAppConfiguracion,
  ResultadoPruebaConfiguracion,
  WhatsAppConfiguracion,
  WhatsAppProveedor,
} from '../types';

const initialForm: GuardarWhatsAppConfiguracion = {
  codigoSistema: 'CLINICA_DENTAL',
  nombreEmpresa: '',
  nombreCanal: '',
  proveedor: 'MetaCloud',
  numeroTelefono: '',
  phoneNumberId: '',
  wabaId: '',
  apiBaseUrl: '',
  accessToken: '',
  webhookVerifyToken: '',
  webhookSecret: '',
  activo: true,
  esPredeterminado: true,
  metadataJson: '',
};

export default function WhatsAppConfiguracionPage() {
  const { success, error } = useNotify();
  const { confirm } = useConfirm();

  const [items, setItems] = useState<WhatsAppConfiguracion[]>([]);
  const [filtroSistema, setFiltroSistema] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [testingId, setTestingId] = useState<number | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WhatsAppConfiguracion | null>(null);
  const [form, setForm] = useState<GuardarWhatsAppConfiguracion>(initialForm);
  const [isSaving, setIsSaving] = useState(false);

  const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

  const cargarConfiguraciones = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await api.get<WhatsAppConfiguracion[]>('/WhatsApp/configuraciones', {
        params: filtroSistema.trim() ? { codigoSistema: filtroSistema.trim() } : undefined,
      });
      setItems(response.data ?? []);
    } catch {
      error({ titulo: 'Error', descripcion: 'No se pudieron cargar las configuraciones de WhatsApp.' });
    } finally {
      setIsLoading(false);
    }
  }, [error, filtroSistema]);

  useEffect(() => {
    const timer = setTimeout(cargarConfiguraciones, 200);
    return () => clearTimeout(timer);
  }, [cargarConfiguraciones]);

  const abrirNuevo = () => {
    setEditingItem(null);
    setForm(initialForm);
    setIsModalOpen(true);
  };

  const abrirEditar = (item: WhatsAppConfiguracion) => {
    setEditingItem(item);
    setForm({
      codigoSistema: item.codigoSistema,
      nombreEmpresa: item.nombreEmpresa,
      nombreCanal: item.nombreCanal,
      proveedor: item.proveedor,
      numeroTelefono: item.numeroTelefono,
      phoneNumberId: item.phoneNumberId ?? '',
      wabaId: item.wabaId ?? '',
      apiBaseUrl: item.apiBaseUrl ?? '',
      accessToken: '',
      webhookVerifyToken: '',
      webhookSecret: '',
      activo: item.activo,
      esPredeterminado: item.esPredeterminado,
      metadataJson: item.metadataJson ?? '',
    });
    setIsModalOpen(true);
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (editingItem) {
        await api.put(`/WhatsApp/configuraciones/${editingItem.id}`, form);
        success({ titulo: 'Actualizado', descripcion: 'Configuración guardada correctamente en la BD.' });
      } else {
        await api.post('/WhatsApp/configuraciones', form);
        success({ titulo: 'Creado', descripcion: 'Nueva línea de WhatsApp registrada en la BD.' });
      }
      setIsModalOpen(false);
      await cargarConfiguraciones();
    } catch (err) {
      console.error(err);
      const msg = (err as AxiosError<{ message?: string }>).response?.data?.message;
      error({ titulo: 'Error al guardar', descripcion: msg || 'Verifica los datos ingresados.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleEstado = async (item: WhatsAppConfiguracion) => {
    try {
      await api.patch(`/WhatsApp/configuraciones/${item.id}/estado`, { activo: !item.activo });
      success({
        titulo: item.activo ? 'Línea desactivada' : 'Línea activada',
        descripcion: item.activo
          ? 'El historial de chats se conserva en modo solo lectura.'
          : 'La línea ya puede enviar y recibir mensajes.',
      });
      cargarConfiguraciones();
    } catch {
      error({ titulo: 'Error', descripcion: 'No se pudo cambiar el estado.' });
    }
  };

  const handlePredeterminado = async (item: WhatsAppConfiguracion) => {
    try {
      await api.patch(`/WhatsApp/configuraciones/${item.id}/predeterminado`);
      success({
        titulo: 'Predeterminada',
        descripcion: `${item.nombreCanal} es ahora la línea principal para ${item.codigoSistema}.`,
      });
      cargarConfiguraciones();
    } catch {
      error({ titulo: 'Error', descripcion: 'No se pudo establecer como predeterminada.' });
    }
  };

  const handleProbar = async (item: WhatsAppConfiguracion) => {
    setTestingId(item.id);
    try {
      const response = await api.post<ResultadoPruebaConfiguracion>(`/WhatsApp/configuraciones/${item.id}/probar`);
      if (response.data.exitoso) {
        success({ titulo: 'Conexión exitosa', descripcion: response.data.mensaje });
      } else {
        error({
          titulo: 'Prueba fallida',
          descripcion: response.data.detalle
            ? `${response.data.mensaje} (${response.data.detalle})`
            : response.data.mensaje,
        });
      }
    } catch {
      error({ titulo: 'Error', descripcion: 'No se pudo ejecutar la prueba de conexión.' });
    } finally {
      setTestingId(null);
    }
  };

  const handleEliminar = async (item: WhatsAppConfiguracion) => {
    const ok = await confirm({
      title: 'Eliminar configuración',
      message: `¿Seguro que deseas eliminar "${item.nombreCanal}" (+${item.numeroTelefono})? Si tiene chats asociados, desactívala en su lugar.`,
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
    });
    if (!ok) return;

    try {
      await api.delete(`/WhatsApp/configuraciones/${item.id}`);
      success({ titulo: 'Eliminada', descripcion: 'La configuración se eliminó correctamente.' });
      cargarConfiguraciones();
    } catch (err) {
      const msg = (err as AxiosError<{ message?: string }>).response?.data?.message;
      error({ titulo: 'No se pudo eliminar', descripcion: msg || 'Error al eliminar la configuración.' });
    }
  };

  const copiarTexto = async (texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      success({ titulo: 'Copiado', descripcion: 'URL de webhook copiada al portapapeles.' });
    } catch {
      error({ titulo: 'Error', descripcion: 'No se pudo copiar al portapapeles.' });
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100';
  const labelClass = 'mb-1 block text-xs font-semibold text-slate-700';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Configuración de WhatsApp (BD)</h1>
          <p className="text-sm text-slate-500">
            Administra números de empresa, credenciales y sistemas para escalar a múltiples plataformas o cambiar de número sin tocar código.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/whatsapp/chats"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <MessageCircle size={16} />
            Ir a Chats
          </Link>
          <button
            type="button"
            onClick={abrirNuevo}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={16} />
            Nueva línea / sistema
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-slate-600">Filtrar por sistema:</label>
          <input
            type="text"
            value={filtroSistema}
            onChange={(e) => setFiltroSistema(e.target.value)}
            placeholder="Ej: CLINICA_DENTAL"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-blue-600"
          />
        </div>
        <span className="text-xs text-slate-500">
          {items.length} configuración(es) registrada(s)
        </span>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
          Cargando configuraciones...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-600">No hay líneas de WhatsApp configuradas.</p>
          <p className="mt-1 text-xs text-slate-400">
            Crea la primera configuración para conectar tu número de empresa.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((item) => {
            const metaUrl = `${apiBase}${item.webhookPathMeta}`;
            const inboundUrl = `${apiBase}${item.webhookPathInbound}`;
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-sm ${
                  item.activo ? 'border-slate-200' : 'border-amber-200 bg-amber-50/30'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-slate-800">{item.nombreCanal}</h2>
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                          {item.codigoSistema}
                        </span>
                        {item.esPredeterminado && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                            <Star size={11} />
                            Principal
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {item.nombreEmpresa} · Proveedor: <strong>{item.proveedor}</strong>
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {item.activo ? 'Activa' : 'Inactiva'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    <div>
                      <span className="block text-[10px] uppercase text-slate-400">Número</span>
                      <span className="font-semibold text-slate-800">+{item.numeroTelefono}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-slate-400">PhoneNumberId / Instancia</span>
                      <span className="font-semibold text-slate-800">{item.phoneNumberId || '—'}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-slate-400">Token acceso</span>
                      <span>{item.tieneAccessToken ? item.accessTokenEnmascarado : 'No configurado'}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-slate-400">Chats / No leídos</span>
                      <span>
                        {item.totalConversaciones} / <strong>{item.totalNoLeidos}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                      <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase text-slate-400">Webhook Meta</span>
                        <code className="block truncate text-[11px] text-slate-700">{metaUrl}</code>
                      </div>
                      <button
                        type="button"
                        onClick={() => copiarTexto(metaUrl)}
                        className="shrink-0 rounded p-1 text-slate-500 hover:bg-slate-200"
                        title="Copiar URL"
                      >
                        <Copy size={14} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                      <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase text-slate-400">Webhook Genérico (Inbound)</span>
                        <code className="block truncate text-[11px] text-slate-700">{inboundUrl}</code>
                      </div>
                      <button
                        type="button"
                        onClick={() => copiarTexto(inboundUrl)}
                        className="shrink-0 rounded p-1 text-slate-500 hover:bg-slate-200"
                        title="Copiar URL"
                      >
                        <Copy size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={testingId === item.id}
                    onClick={() => handleProbar(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Activity size={13} />
                    {testingId === item.id ? 'Probando...' : 'Probar'}
                  </button>
                  {!item.esPredeterminado && (
                    <button
                      type="button"
                      onClick={() => handlePredeterminado(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100"
                    >
                      <Star size={13} />
                      Hacer principal
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleEstado(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Power size={13} />
                    {item.activo ? 'Desactivar' : 'Activar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => abrirEditar(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                  >
                    <Pencil size={13} />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEliminar(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                  >
                    <Trash2 size={13} />
                    Eliminar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Crear / Editar */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleGuardar} className="flex w-full min-w-80 flex-col gap-4 p-5 sm:min-w-[560px]">
          <h2 className="border-b border-slate-200 pb-3 text-lg font-bold text-slate-800">
            {editingItem ? 'Editar configuración de WhatsApp' : 'Nueva configuración de WhatsApp'}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Código de sistema *</label>
              <input
                required
                className={inputClass}
                value={form.codigoSistema}
                onChange={(e) => setForm((f) => ({ ...f, codigoSistema: e.target.value }))}
                placeholder="CLINICA_DENTAL"
              />
            </div>
            <div>
              <label className={labelClass}>Proveedor *</label>
              <select
                className={inputClass}
                value={form.proveedor}
                onChange={(e) => setForm((f) => ({ ...f, proveedor: e.target.value as WhatsAppProveedor }))}
              >
                <option value="MetaCloud">Meta Cloud API</option>
                <option value="Evolution">Evolution API</option>
                <option value="Twilio">Twilio (Bridge URL)</option>
                <option value="Custom">Custom Webhook</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Nombre de la empresa *</label>
              <input
                required
                className={inputClass}
                value={form.nombreEmpresa}
                onChange={(e) => setForm((f) => ({ ...f, nombreEmpresa: e.target.value }))}
                placeholder="Clínica Dental Sonrisas"
              />
            </div>
            <div>
              <label className={labelClass}>Nombre del canal / sede *</label>
              <input
                required
                className={inputClass}
                value={form.nombreCanal}
                onChange={(e) => setForm((f) => ({ ...f, nombreCanal: e.target.value }))}
                placeholder="Recepción Principal"
              />
            </div>
            <div>
              <label className={labelClass}>Número de WhatsApp (con código país) *</label>
              <input
                required
                className={inputClass}
                value={form.numeroTelefono}
                onChange={(e) => setForm((f) => ({ ...f, numeroTelefono: e.target.value }))}
                placeholder="50588887777"
              />
            </div>
            <div>
              <label className={labelClass}>PhoneNumberId / Instancia</label>
              <input
                className={inputClass}
                value={form.phoneNumberId}
                onChange={(e) => setForm((f) => ({ ...f, phoneNumberId: e.target.value }))}
                placeholder="Ej: 109283746554321"
              />
            </div>
            <div>
              <label className={labelClass}>WABA ID (opcional)</label>
              <input
                className={inputClass}
                value={form.wabaId}
                onChange={(e) => setForm((f) => ({ ...f, wabaId: e.target.value }))}
                placeholder="WhatsApp Business Account ID"
              />
            </div>
            <div>
              <label className={labelClass}>API Base URL (opcional)</label>
              <input
                className={inputClass}
                value={form.apiBaseUrl}
                onChange={(e) => setForm((f) => ({ ...f, apiBaseUrl: e.target.value }))}
                placeholder="https://graph.facebook.com/v21.0"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3">
            <div>
              <label className={labelClass}>
                Access Token {editingItem?.tieneAccessToken ? '(vacío = conservar)' : ''}
              </label>
              <input
                type="password"
                className={inputClass}
                value={form.accessToken}
                onChange={(e) => setForm((f) => ({ ...f, accessToken: e.target.value }))}
                placeholder={editingItem?.accessTokenEnmascarado || 'Token Bearer / API Key'}
              />
            </div>
            <div>
              <label className={labelClass}>
                Webhook Verify Token {editingItem?.tieneWebhookVerifyToken ? '(vacío = conservar)' : ''}
              </label>
              <input
                type="password"
                className={inputClass}
                value={form.webhookVerifyToken}
                onChange={(e) => setForm((f) => ({ ...f, webhookVerifyToken: e.target.value }))}
                placeholder={editingItem?.webhookVerifyTokenEnmascarado || 'Token verificación'}
              />
            </div>
            <div>
              <label className={labelClass}>
                Webhook Secret {editingItem?.tieneWebhookSecret ? '(vacío = conservar)' : ''}
              </label>
              <input
                type="password"
                className={inputClass}
                value={form.webhookSecret}
                onChange={(e) => setForm((f) => ({ ...f, webhookSecret: e.target.value }))}
                placeholder={editingItem?.webhookSecretEnmascarado || 'App Secret (opcional)'}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Metadata JSON (opcional)</label>
            <textarea
              rows={2}
              className={inputClass}
              value={form.metadataJson}
              onChange={(e) => setForm((f) => ({ ...f, metadataJson: e.target.value }))}
              placeholder='{"sucursal":"Central","horario":"08:00-17:00"}'
            />
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm((f) => ({ ...f, activo: e.target.checked }))}
                className="rounded border-slate-300 text-blue-600"
              />
              Configuración activa
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.esPredeterminado}
                onChange={(e) => setForm((f) => ({ ...f, esPredeterminado: e.target.checked }))}
                className="rounded border-slate-300 text-blue-600"
              />
              Línea principal de este sistema
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSaving ? 'Guardando...' : editingItem ? 'Guardar cambios' : 'Crear configuración'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
