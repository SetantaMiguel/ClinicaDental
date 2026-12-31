export type WhatsAppProveedor = 'MetaCloud' | 'Evolution' | 'Twilio' | 'Custom';
export type WhatsAppEstadoConversacion = 'abierto' | 'resuelto' | 'archivado';

export interface WhatsAppConfiguracion {
  id: number;
  codigoSistema: string;
  nombreEmpresa: string;
  nombreCanal: string;
  proveedor: WhatsAppProveedor;
  numeroTelefono: string;
  phoneNumberId?: string | null;
  wabaId?: string | null;
  apiBaseUrl?: string | null;
  tieneAccessToken: boolean;
  accessTokenEnmascarado?: string | null;
  tieneWebhookVerifyToken: boolean;
  webhookVerifyTokenEnmascarado?: string | null;
  tieneWebhookSecret: boolean;
  webhookSecretEnmascarado?: string | null;
  activo: boolean;
  esPredeterminado: boolean;
  metadataJson?: string | null;
  fechaCreacion: string;
  fechaActualizacion: string;
  usuarioCreacion: string;
  totalConversaciones: number;
  totalNoLeidos: number;
  webhookPathMeta: string;
  webhookPathInbound: string;
}

export interface GuardarWhatsAppConfiguracion {
  codigoSistema: string;
  nombreEmpresa: string;
  nombreCanal: string;
  proveedor: WhatsAppProveedor;
  numeroTelefono: string;
  phoneNumberId?: string;
  wabaId?: string;
  apiBaseUrl?: string;
  accessToken?: string;
  webhookVerifyToken?: string;
  webhookSecret?: string;
  activo: boolean;
  esPredeterminado: boolean;
  metadataJson?: string;
}

export interface ResultadoPruebaConfiguracion {
  exitoso: boolean;
  mensaje: string;
  proveedor?: string | null;
  detalle?: string | null;
}

export interface WhatsAppConversacion {
  id: number;
  whatsAppConfiguracionId: number;
  codigoSistema: string;
  nombreCanal: string;
  numeroEmpresa: string;
  configuracionActiva: boolean;
  pacienteId?: number | null;
  pacienteNombre?: string | null;
  contactoTelefono: string;
  contactoNombre: string;
  ultimoMensaje: string;
  ultimoMensajeFecha: string;
  ultimaDireccion: 'entrante' | 'saliente' | string;
  mensajesNoLeidos: number;
  estado: WhatsAppEstadoConversacion;
  asignadoA?: string | null;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface WhatsAppMensaje {
  id: number;
  conversacionId: number;
  externalMessageId?: string | null;
  direccion: 'entrante' | 'saliente' | string;
  tipoMensaje: string;
  contenido: string;
  mediaUrl?: string | null;
  mediaMimeType?: string | null;
  mediaNombreArchivo?: string | null;
  estadoEnvio: string;
  errorDetalle?: string | null;
  remitenteNombre?: string | null;
  enviadoPorUsuario?: string | null;
  fechaMensaje: string;
  fechaCreacion: string;
}

export interface WhatsAppResumen {
  totalConfiguraciones: number;
  configuracionesActivas: number;
  totalConversaciones: number;
  conversacionesAbiertas: number;
  totalMensajesNoLeidos: number;
}
