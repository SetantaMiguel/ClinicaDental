export type TipoDenticion = 'adulto' | 'pediatrico' | 'mixto';

export type SuperficieDental =
  | 'vestibular'
  | 'lingual'
  | 'mesial'
  | 'distal'
  | 'oclusal';

export type EstadoDental =
  | 'sano'
  | 'caries'
  | 'obturado'
  | 'ausente'
  | 'corona'
  | 'endodoncia'
  | 'extraccion_indicada'
  | 'implante'
  | 'protesis'
  | 'fractura'
  | 'sellante';

export interface OdontogramaSuperficieDTO {
  id?: number;
  superficie: SuperficieDental;
  estado: EstadoDental;
  observacion?: string | null;
  fechaModificacion?: string;
}

export interface OdontogramaDienteDTO {
  id?: number;
  numeroPieza: number;
  estadoGeneral: EstadoDental;
  observaciones: string;
  fechaModificacion?: string;
  superficies: OdontogramaSuperficieDTO[];
}

export interface OdontogramaDTO {
  id: number;
  pacienteId: number;
  pacienteNombre: string;
  fechaRegistro: string;
  fechaActualizacion: string;
  tipoDenticion: TipoDenticion;
  observaciones: string;
  usuarioCreacion: string;
  dientes: OdontogramaDienteDTO[];
}

export interface GuardarOdontogramaSuperficieDTO {
  superficie: SuperficieDental;
  estado: EstadoDental;
  observacion?: string | null;
}

export interface GuardarOdontogramaDienteDTO {
  numeroPieza: number;
  estadoGeneral: EstadoDental;
  observaciones: string;
  superficies: GuardarOdontogramaSuperficieDTO[];
}

export interface GuardarOdontogramaDTO {
  pacienteId: number;
  tipoDenticion: TipoDenticion;
  observaciones: string;
  dientes: GuardarOdontogramaDienteDTO[];
}
