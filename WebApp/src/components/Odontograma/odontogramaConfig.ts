import type { EstadoDental, SuperficieDental } from '../../types/Odontograma';

export type TipoPieza = 'molar' | 'premolar' | 'canino' | 'incisivo';
export type Arcada = 'superior' | 'inferior';
export type Lado = 'derecho' | 'izquierdo';

export interface PiezaDentalInfo {
  numero: number;
  nombre: string;
  nombreCorto: string;
  cuadrante: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  arcada: Arcada;
  lado: Lado;
  tipo: TipoPieza;
  temporal: boolean;
}

export interface EstadoDentalConfig {
  codigo: EstadoDental;
  etiqueta: string;
  sigla: string;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  /** 'superficie' = solo caras, 'pieza' = pieza completa, 'ambos' = ambos modos */
  alcance: 'superficie' | 'pieza' | 'ambos';
  descripcion: string;
}

export const ESTADOS_DENTALES: EstadoDentalConfig[] = [
  {
    codigo: 'sano',
    etiqueta: 'Sano',
    sigla: 'S',
    color: '#ffffff',
    bgClass: 'bg-white',
    borderClass: 'border-slate-300',
    textClass: 'text-slate-700',
    alcance: 'ambos',
    descripcion: 'Pieza o superficie sin hallazgos patológicos',
  },
  {
    codigo: 'caries',
    etiqueta: 'Caries',
    sigla: 'C',
    color: '#dc2626',
    bgClass: 'bg-red-50',
    borderClass: 'border-red-300',
    textClass: 'text-red-700',
    alcance: 'ambos',
    descripcion: 'Lesión cariosa activa',
  },
  {
    codigo: 'obturado',
    etiqueta: 'Obturado',
    sigla: 'O',
    color: '#2563eb',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-300',
    textClass: 'text-blue-700',
    alcance: 'ambos',
    descripcion: 'Restauración o resina realizada',
  },
  {
    codigo: 'sellante',
    etiqueta: 'Sellante',
    sigla: 'SE',
    color: '#0d9488',
    bgClass: 'bg-teal-50',
    borderClass: 'border-teal-300',
    textClass: 'text-teal-700',
    alcance: 'superficie',
    descripcion: 'Sellante de fosas y fisuras',
  },
  {
    codigo: 'fractura',
    etiqueta: 'Fractura',
    sigla: 'F',
    color: '#ea580c',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-300',
    textClass: 'text-orange-700',
    alcance: 'ambos',
    descripcion: 'Fractura coronaria o de superficie',
  },
  {
    codigo: 'endodoncia',
    etiqueta: 'Endodoncia',
    sigla: 'TC',
    color: '#7c3aed',
    bgClass: 'bg-violet-50',
    borderClass: 'border-violet-300',
    textClass: 'text-violet-700',
    alcance: 'pieza',
    descripcion: 'Tratamiento de conducto realizado',
  },
  {
    codigo: 'corona',
    etiqueta: 'Corona',
    sigla: 'CO',
    color: '#d97706',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-300',
    textClass: 'text-amber-700',
    alcance: 'pieza',
    descripcion: 'Corona protésica o funda',
  },
  {
    codigo: 'implante',
    etiqueta: 'Implante',
    sigla: 'IM',
    color: '#0284c7',
    bgClass: 'bg-sky-50',
    borderClass: 'border-sky-300',
    textClass: 'text-sky-700',
    alcance: 'pieza',
    descripcion: 'Implante dental osteointegrado',
  },
  {
    codigo: 'protesis',
    etiqueta: 'Prótesis',
    sigla: 'PR',
    color: '#9333ea',
    bgClass: 'bg-purple-50',
    borderClass: 'border-purple-300',
    textClass: 'text-purple-700',
    alcance: 'pieza',
    descripcion: 'Pieza reemplazada por prótesis fija/removible',
  },
  {
    codigo: 'extraccion_indicada',
    etiqueta: 'Extracción ind.',
    sigla: 'EI',
    color: '#be123c',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-300',
    textClass: 'text-rose-700',
    alcance: 'pieza',
    descripcion: 'Pieza con indicación de exodoncia',
  },
  {
    codigo: 'ausente',
    etiqueta: 'Ausente',
    sigla: 'X',
    color: '#475569',
    bgClass: 'bg-slate-100',
    borderClass: 'border-slate-300',
    textClass: 'text-slate-700',
    alcance: 'pieza',
    descripcion: 'Pieza extraída o ausente',
  },
];

export const ESTADOS_MAP: Record<EstadoDental, EstadoDentalConfig> =
  ESTADOS_DENTALES.reduce(
    (acc, item) => {
      acc[item.codigo] = item;
      return acc;
    },
    {} as Record<EstadoDental, EstadoDentalConfig>
  );

export const SUPERFICIES_INFO: {
  codigo: SuperficieDental;
  etiqueta: string;
  etiquetaSuperior: string;
  etiquetaInferior: string;
}[] = [
  { codigo: 'vestibular', etiqueta: 'Vestibular', etiquetaSuperior: 'Vestibular', etiquetaInferior: 'Vestibular' },
  { codigo: 'lingual', etiqueta: 'Palatino / Lingual', etiquetaSuperior: 'Palatino', etiquetaInferior: 'Lingual' },
  { codigo: 'mesial', etiqueta: 'Mesial', etiquetaSuperior: 'Mesial', etiquetaInferior: 'Mesial' },
  { codigo: 'distal', etiqueta: 'Distal', etiquetaSuperior: 'Distal', etiquetaInferior: 'Distal' },
  { codigo: 'oclusal', etiqueta: 'Oclusal / Incisal', etiquetaSuperior: 'Oclusal / Incisal', etiquetaInferior: 'Oclusal / Incisal' },
];

export const getNombreSuperficie = (
  superficie: SuperficieDental,
  arcada: Arcada,
  tipo: TipoPieza
): string => {
  if (superficie === 'lingual') {
    return arcada === 'superior' ? 'Palatino' : 'Lingual';
  }
  if (superficie === 'oclusal') {
    return tipo === 'incisivo' || tipo === 'canino' ? 'Incisal' : 'Oclusal';
  }
  const map: Record<SuperficieDental, string> = {
    vestibular: 'Vestibular',
    lingual: 'Lingual',
    mesial: 'Mesial',
    distal: 'Distal',
    oclusal: 'Oclusal',
  };
  return map[superficie];
};

// Cuadrante 1: Superior Derecho (permanentes 18 → 11)
export const CUADRANTE_1: PiezaDentalInfo[] = [
  { numero: 18, nombre: 'Tercer molar superior derecho', nombreCorto: '3.er Molar', cuadrante: 1, arcada: 'superior', lado: 'derecho', tipo: 'molar', temporal: false },
  { numero: 17, nombre: 'Segundo molar superior derecho', nombreCorto: '2.º Molar', cuadrante: 1, arcada: 'superior', lado: 'derecho', tipo: 'molar', temporal: false },
  { numero: 16, nombre: 'Primer molar superior derecho', nombreCorto: '1.er Molar', cuadrante: 1, arcada: 'superior', lado: 'derecho', tipo: 'molar', temporal: false },
  { numero: 15, nombre: 'Segundo premolar superior derecho', nombreCorto: '2.º Premolar', cuadrante: 1, arcada: 'superior', lado: 'derecho', tipo: 'premolar', temporal: false },
  { numero: 14, nombre: 'Primer premolar superior derecho', nombreCorto: '1.er Premolar', cuadrante: 1, arcada: 'superior', lado: 'derecho', tipo: 'premolar', temporal: false },
  { numero: 13, nombre: 'Canino superior derecho', nombreCorto: 'Canino', cuadrante: 1, arcada: 'superior', lado: 'derecho', tipo: 'canino', temporal: false },
  { numero: 12, nombre: 'Incisivo lateral superior derecho', nombreCorto: 'Inc. Lateral', cuadrante: 1, arcada: 'superior', lado: 'derecho', tipo: 'incisivo', temporal: false },
  { numero: 11, nombre: 'Incisivo central superior derecho', nombreCorto: 'Inc. Central', cuadrante: 1, arcada: 'superior', lado: 'derecho', tipo: 'incisivo', temporal: false },
];

// Cuadrante 2: Superior Izquierdo (permanentes 21 → 28)
export const CUADRANTE_2: PiezaDentalInfo[] = [
  { numero: 21, nombre: 'Incisivo central superior izquierdo', nombreCorto: 'Inc. Central', cuadrante: 2, arcada: 'superior', lado: 'izquierdo', tipo: 'incisivo', temporal: false },
  { numero: 22, nombre: 'Incisivo lateral superior izquierdo', nombreCorto: 'Inc. Lateral', cuadrante: 2, arcada: 'superior', lado: 'izquierdo', tipo: 'incisivo', temporal: false },
  { numero: 23, nombre: 'Canino superior izquierdo', nombreCorto: 'Canino', cuadrante: 2, arcada: 'superior', lado: 'izquierdo', tipo: 'canino', temporal: false },
  { numero: 24, nombre: 'Primer premolar superior izquierdo', nombreCorto: '1.er Premolar', cuadrante: 2, arcada: 'superior', lado: 'izquierdo', tipo: 'premolar', temporal: false },
  { numero: 25, nombre: 'Segundo premolar superior izquierdo', nombreCorto: '2.º Premolar', cuadrante: 2, arcada: 'superior', lado: 'izquierdo', tipo: 'premolar', temporal: false },
  { numero: 26, nombre: 'Primer molar superior izquierdo', nombreCorto: '1.er Molar', cuadrante: 2, arcada: 'superior', lado: 'izquierdo', tipo: 'molar', temporal: false },
  { numero: 27, nombre: 'Segundo molar superior izquierdo', nombreCorto: '2.º Molar', cuadrante: 2, arcada: 'superior', lado: 'izquierdo', tipo: 'molar', temporal: false },
  { numero: 28, nombre: 'Tercer molar superior izquierdo', nombreCorto: '3.er Molar', cuadrante: 2, arcada: 'superior', lado: 'izquierdo', tipo: 'molar', temporal: false },
];

// Cuadrante 4: Inferior Derecho (permanentes 48 → 41)
export const CUADRANTE_4: PiezaDentalInfo[] = [
  { numero: 48, nombre: 'Tercer molar inferior derecho', nombreCorto: '3.er Molar', cuadrante: 4, arcada: 'inferior', lado: 'derecho', tipo: 'molar', temporal: false },
  { numero: 47, nombre: 'Segundo molar inferior derecho', nombreCorto: '2.º Molar', cuadrante: 4, arcada: 'inferior', lado: 'derecho', tipo: 'molar', temporal: false },
  { numero: 46, nombre: 'Primer molar inferior derecho', nombreCorto: '1.er Molar', cuadrante: 4, arcada: 'inferior', lado: 'derecho', tipo: 'molar', temporal: false },
  { numero: 45, nombre: 'Segundo premolar inferior derecho', nombreCorto: '2.º Premolar', cuadrante: 4, arcada: 'inferior', lado: 'derecho', tipo: 'premolar', temporal: false },
  { numero: 44, nombre: 'Primer premolar inferior derecho', nombreCorto: '1.er Premolar', cuadrante: 4, arcada: 'inferior', lado: 'derecho', tipo: 'premolar', temporal: false },
  { numero: 43, nombre: 'Canino inferior derecho', nombreCorto: 'Canino', cuadrante: 4, arcada: 'inferior', lado: 'derecho', tipo: 'canino', temporal: false },
  { numero: 42, nombre: 'Incisivo lateral inferior derecho', nombreCorto: 'Inc. Lateral', cuadrante: 4, arcada: 'inferior', lado: 'derecho', tipo: 'incisivo', temporal: false },
  { numero: 41, nombre: 'Incisivo central inferior derecho', nombreCorto: 'Inc. Central', cuadrante: 4, arcada: 'inferior', lado: 'derecho', tipo: 'incisivo', temporal: false },
];

// Cuadrante 3: Inferior Izquierdo (permanentes 31 → 38)
export const CUADRANTE_3: PiezaDentalInfo[] = [
  { numero: 31, nombre: 'Incisivo central inferior izquierdo', nombreCorto: 'Inc. Central', cuadrante: 3, arcada: 'inferior', lado: 'izquierdo', tipo: 'incisivo', temporal: false },
  { numero: 32, nombre: 'Incisivo lateral inferior izquierdo', nombreCorto: 'Inc. Lateral', cuadrante: 3, arcada: 'inferior', lado: 'izquierdo', tipo: 'incisivo', temporal: false },
  { numero: 33, nombre: 'Canino inferior izquierdo', nombreCorto: 'Canino', cuadrante: 3, arcada: 'inferior', lado: 'izquierdo', tipo: 'canino', temporal: false },
  { numero: 34, nombre: 'Primer premolar inferior izquierdo', nombreCorto: '1.er Premolar', cuadrante: 3, arcada: 'inferior', lado: 'izquierdo', tipo: 'premolar', temporal: false },
  { numero: 35, nombre: 'Segundo premolar inferior izquierdo', nombreCorto: '2.º Premolar', cuadrante: 3, arcada: 'inferior', lado: 'izquierdo', tipo: 'premolar', temporal: false },
  { numero: 36, nombre: 'Primer molar inferior izquierdo', nombreCorto: '1.er Molar', cuadrante: 3, arcada: 'inferior', lado: 'izquierdo', tipo: 'molar', temporal: false },
  { numero: 37, nombre: 'Segundo molar inferior izquierdo', nombreCorto: '2.º Molar', cuadrante: 3, arcada: 'inferior', lado: 'izquierdo', tipo: 'molar', temporal: false },
  { numero: 38, nombre: 'Tercer molar inferior izquierdo', nombreCorto: '3.er Molar', cuadrante: 3, arcada: 'inferior', lado: 'izquierdo', tipo: 'molar', temporal: false },
];

// Cuadrante 5: Superior Derecho Temporal (55 → 51)
export const CUADRANTE_5: PiezaDentalInfo[] = [
  { numero: 55, nombre: 'Segundo molar temporal superior derecho', nombreCorto: '2.º Molar temp.', cuadrante: 5, arcada: 'superior', lado: 'derecho', tipo: 'molar', temporal: true },
  { numero: 54, nombre: 'Primer molar temporal superior derecho', nombreCorto: '1.er Molar temp.', cuadrante: 5, arcada: 'superior', lado: 'derecho', tipo: 'molar', temporal: true },
  { numero: 53, nombre: 'Canino temporal superior derecho', nombreCorto: 'Canino temp.', cuadrante: 5, arcada: 'superior', lado: 'derecho', tipo: 'canino', temporal: true },
  { numero: 52, nombre: 'Incisivo lateral temporal superior derecho', nombreCorto: 'Inc. Lat. temp.', cuadrante: 5, arcada: 'superior', lado: 'derecho', tipo: 'incisivo', temporal: true },
  { numero: 51, nombre: 'Incisivo central temporal superior derecho', nombreCorto: 'Inc. Cen. temp.', cuadrante: 5, arcada: 'superior', lado: 'derecho', tipo: 'incisivo', temporal: true },
];

// Cuadrante 6: Superior Izquierdo Temporal (61 → 65)
export const CUADRANTE_6: PiezaDentalInfo[] = [
  { numero: 61, nombre: 'Incisivo central temporal superior izquierdo', nombreCorto: 'Inc. Cen. temp.', cuadrante: 6, arcada: 'superior', lado: 'izquierdo', tipo: 'incisivo', temporal: true },
  { numero: 62, nombre: 'Incisivo lateral temporal superior izquierdo', nombreCorto: 'Inc. Lat. temp.', cuadrante: 6, arcada: 'superior', lado: 'izquierdo', tipo: 'incisivo', temporal: true },
  { numero: 63, nombre: 'Canino temporal superior izquierdo', nombreCorto: 'Canino temp.', cuadrante: 6, arcada: 'superior', lado: 'izquierdo', tipo: 'canino', temporal: true },
  { numero: 64, nombre: 'Primer molar temporal superior izquierdo', nombreCorto: '1.er Molar temp.', cuadrante: 6, arcada: 'superior', lado: 'izquierdo', tipo: 'molar', temporal: true },
  { numero: 65, nombre: 'Segundo molar temporal superior izquierdo', nombreCorto: '2.º Molar temp.', cuadrante: 6, arcada: 'superior', lado: 'izquierdo', tipo: 'molar', temporal: true },
];

// Cuadrante 8: Inferior Derecho Temporal (85 → 81)
export const CUADRANTE_8: PiezaDentalInfo[] = [
  { numero: 85, nombre: 'Segundo molar temporal inferior derecho', nombreCorto: '2.º Molar temp.', cuadrante: 8, arcada: 'inferior', lado: 'derecho', tipo: 'molar', temporal: true },
  { numero: 84, nombre: 'Primer molar temporal inferior derecho', nombreCorto: '1.er Molar temp.', cuadrante: 8, arcada: 'inferior', lado: 'derecho', tipo: 'molar', temporal: true },
  { numero: 83, nombre: 'Canino temporal inferior derecho', nombreCorto: 'Canino temp.', cuadrante: 8, arcada: 'inferior', lado: 'derecho', tipo: 'canino', temporal: true },
  { numero: 82, nombre: 'Incisivo lateral temporal inferior derecho', nombreCorto: 'Inc. Lat. temp.', cuadrante: 8, arcada: 'inferior', lado: 'derecho', tipo: 'incisivo', temporal: true },
  { numero: 81, nombre: 'Incisivo central temporal inferior derecho', nombreCorto: 'Inc. Cen. temp.', cuadrante: 8, arcada: 'inferior', lado: 'derecho', tipo: 'incisivo', temporal: true },
];

// Cuadrante 7: Inferior Izquierdo Temporal (71 → 75)
export const CUADRANTE_7: PiezaDentalInfo[] = [
  { numero: 71, nombre: 'Incisivo central temporal inferior izquierdo', nombreCorto: 'Inc. Cen. temp.', cuadrante: 7, arcada: 'inferior', lado: 'izquierdo', tipo: 'incisivo', temporal: true },
  { numero: 72, nombre: 'Incisivo lateral temporal inferior izquierdo', nombreCorto: 'Inc. Lat. temp.', cuadrante: 7, arcada: 'inferior', lado: 'izquierdo', tipo: 'incisivo', temporal: true },
  { numero: 73, nombre: 'Canino temporal inferior izquierdo', nombreCorto: 'Canino temp.', cuadrante: 7, arcada: 'inferior', lado: 'izquierdo', tipo: 'canino', temporal: true },
  { numero: 74, nombre: 'Primer molar temporal inferior izquierdo', nombreCorto: '1.er Molar temp.', cuadrante: 7, arcada: 'inferior', lado: 'izquierdo', tipo: 'molar', temporal: true },
  { numero: 75, nombre: 'Segundo molar temporal inferior izquierdo', nombreCorto: '2.º Molar temp.', cuadrante: 7, arcada: 'inferior', lado: 'izquierdo', tipo: 'molar', temporal: true },
];

export const TODAS_LAS_PIEZAS: PiezaDentalInfo[] = [
  ...CUADRANTE_1,
  ...CUADRANTE_2,
  ...CUADRANTE_4,
  ...CUADRANTE_3,
  ...CUADRANTE_5,
  ...CUADRANTE_6,
  ...CUADRANTE_8,
  ...CUADRANTE_7,
];

export const PIEZAS_MAP: Record<number, PiezaDentalInfo> = TODAS_LAS_PIEZAS.reduce(
  (acc, pieza) => {
    acc[pieza.numero] = pieza;
    return acc;
  },
  {} as Record<number, PiezaDentalInfo>
);
