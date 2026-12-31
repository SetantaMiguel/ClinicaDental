
import Dashboard from '../pages/Dashboard';
import Pacientes from '../pages/Pacientes';
import Usuarios from '../pages/Usuarios';
import React from 'react';
import Citas from '../pages/CitasCalendar';
import ConfigSistema from '../pages/ServiciosClinica';
import CitasResumen from '../pages/CitasResumen';
import ClinicalHistory from '../pages/ClinicalHistory';
import WhatsAppChats from '../pages/WhatsAppChats';
import WhatsAppConfiguracion from '../pages/WhatsAppConfiguracion';

export interface RouteConfig {
  path: string;
  element: React.ComponentType<any>;
  isPrivate: boolean;
  label?: string;
}

export const routes: RouteConfig[] = [
  { path: '/dashboard', element: Dashboard, isPrivate: true, label: 'Inicio' },
  { path: '/', element: Dashboard, isPrivate: true, label: 'Inicio' },
  { path: '/pacientes', element: Pacientes, isPrivate: true, label: 'Pacientes' },
  { path: '/usuarios', element: Usuarios, isPrivate: true, label: 'Usuarios' },
  { path: '/citas', element: Citas, isPrivate: true, label: 'Citas' },
  { path: '/servicios', element: ConfigSistema, isPrivate: true, label: 'Servicios Clinica' },
  { path: '/citasListado', element: CitasResumen, isPrivate: true, label: 'Citas resumen' },
  { path: '/historialClinico/:id', element: ClinicalHistory, isPrivate: true, label: 'Historial Clínico' },
  { path: '/historialClinico/:id/odontograma', element: ClinicalHistory, isPrivate: true, label: 'Odontograma' },
  { path: '/whatsapp/chats', element: WhatsAppChats, isPrivate: true, label: 'Chats WhatsApp' },
  { path: '/whatsapp/configuracion', element: WhatsAppConfiguracion, isPrivate: true, label: 'Configuración WhatsApp' },
];