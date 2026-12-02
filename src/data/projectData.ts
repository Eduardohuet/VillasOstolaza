export type RenderCategory = 'exteriores' | 'interiores' | 'suites' | 'entorno';

export const PROJECT_COORDS_DECIMAL = '43.314459, -2.010574';
export const PROJECT_COORDS_DMS = '43°18\'52"N · 2°00\'38"W';
export const PROJECT_MAPS_URL = 'https://maps.google.com/?q=43.314459,-2.010574';

export interface RenderAsset {
  id: string;
  src: string;
  fallbackSrc: string;
  fallbackPosition?: string;
  title: string;
  space: string;
  elevation: string;
  description: string;
  category: RenderCategory;
  aspect?: 'landscape' | 'portrait' | 'wide' | 'square';
}

export const RENDERS: Record<string, RenderAsset> = {
  portada: {
    id: 'portada',
    src: '/assets/aistudio/portada_6a7865c5.webp',
    fallbackSrc: '/assets/aistudio/Dron2-scaled_80117356.webp',
    title: 'Perspectiva desde la Ladera Verde',
    space: 'Portada Arquitectónica · Igueldo 84',
    elevation: '+14.0 m',
    description:
      'Alzado ascendente entre la vegetación autóctona de Igueldo revelando el contraste entre el zócalo de mampostería y los volúmenes puros de piedra y madera.',
    category: 'exteriores',
    aspect: 'square',
  },
  dron1: {
    id: 'dron1',
    src: '/assets/aistudio/Dron1-scaled_a94b6a68.webp',
    fallbackSrc: '/assets/aistudio/Dron2-scaled_80117356.webp',
    title: 'Conjunto Aéreo en Ladera',
    space: 'Implantación & Soláriums',
    elevation: '+42.0 m',
    description:
      'Vista aérea de las dos villas gemelas integradas en la pendiente verde de Igueldo, con cubiertas solárium, piscinas infinity y pabellón pérgola.',
    category: 'exteriores',
    aspect: 'wide',
  },
  dron2: {
    id: 'dron2',
    src: '/assets/aistudio/Dron2-scaled_80117356.webp',
    fallbackSrc: '/assets/aistudio/Dron1-scaled_a94b6a68.webp',
    title: 'Alzado Frontal Arquitectónico',
    space: 'Fachada Sur & Basamento',
    elevation: '+18.0 m',
    description:
      'Basamento masivo de mampostería de piedra natural coronado por piscinas de frente acristalado y volúmenes superiores en piedra gris y madera oscura.',
    category: 'exteriores',
    aspect: 'wide',
  },
  rooftop1: {
    id: 'rooftop1',
    src: '/assets/aistudio/Rooftop-scaled_e0630d27.webp',
    fallbackSrc: '/assets/aistudio/Dron1-scaled_a94b6a68.webp',
    title: 'Solárium Cubierta & Zona Chill-Out',
    space: 'Cubierta Solárium · N+4',
    elevation: '+18.0 m',
    description:
      'Terraza superior rodeada por las copas del bosque de Igueldo con camas balinesas, salón exterior, barra de diseño y lucernario central en tono óxido.',
    category: 'exteriores',
    aspect: 'wide',
  },
  rooftop2: {
    id: 'rooftop2',
    src: '/assets/aistudio/Rooftop2-scaled_55efec8b.webp',
    fallbackSrc: '/assets/aistudio/Rooftop-scaled_e0630d27.webp',
    title: 'Mirador Panorámico a Donostia',
    space: 'Cubierta Solárium · Horizonte Bahía',
    elevation: '+18.0 m',
    description:
      'Perspectiva abierta desde la cubierta solárium contemplando el skyline de Donostia–San Sebastián y los montes guipuzcoanos tras barandillas de vidrio.',
    category: 'exteriores',
    aspect: 'wide',
  },
  piscina2: {
    id: 'piscina2',
    src: '/assets/aistudio/Piscina2-scaled_65f4f6eb.webp',
    fallbackSrc: '/assets/aistudio/Dron1-scaled_a94b6a68.webp',
    title: 'Terraza & Piscina Desbordante',
    space: 'Plataforma Exterior · Planta Noble',
    elevation: '+12.0 m',
    description:
      'Terraza principal con piscina infinity suspendida sobre la ladera, zona de tumbonas, comedor bajo porche y rincón acristalado hacia el patio interior de bambú.',
    category: 'exteriores',
    aspect: 'landscape',
  },
  cocina1: {
    id: 'cocina1',
    src: '/assets/aistudio/Cocina1-scaled_9969765d.webp',
    fallbackSrc: '/assets/aistudio/Salon3-scaled_6f47ea2a.webp',
    title: 'Cocina de Autor en Mármol Verde',
    space: 'Planta Noble · Isla Acanalada',
    elevation: '+9.0 m',
    description:
      'Mármol verde veteado, isla acanalada con taburetes de roble, carpintería cálida a medida, pavimento en espiga y apertura panorámica hacia el jardín.',
    category: 'interiores',
    aspect: 'landscape',
  },
  salon1: {
    id: 'salon1',
    src: '/assets/aistudio/Salon1-scaled_cdb13f05.webp',
    fallbackSrc: '/assets/aistudio/Salon4-scaled_17a5d5b7.webp',
    title: 'Comedor Panorámico & Patio de Bambú',
    space: 'Planta Noble · Vistas a Donostia',
    elevation: '+9.0 m',
    description:
      'Zona de comedor suspendida frente al horizonte de la ciudad, enmarcada por el atrio acristalado de bambú y la isla de piedra natural.',
    category: 'interiores',
    aspect: 'wide',
  },
  salon3: {
    id: 'salon3',
    src: '/assets/aistudio/Salon3-scaled_6f47ea2a.webp',
    fallbackSrc: '/assets/aistudio/Cocina1-scaled_9969765d.webp',
    title: 'Cocina Abierta & Salón de Doble Altura',
    space: 'Planta Noble · Chimenea & Bosque',
    elevation: '+9.0 m',
    description:
      'Continuidad espacial entre la isla de mármol y el estar de doble altura con chimenea arquitectónica, revestimiento mineral y grandes paños al jardín.',
    category: 'interiores',
    aspect: 'landscape',
  },
  salon4: {
    id: 'salon4',
    src: '/assets/aistudio/Salon4-scaled_17a5d5b7.webp',
    fallbackSrc: '/assets/aistudio/Salon1-scaled_cdb13f05.webp',
    title: 'Salón Principal & Escalera Escultórica',
    space: 'Planta Noble · Estar & Atrio',
    elevation: '+9.0 m',
    description:
      'Salón bañado en luz natural con ventanales correderos hacia el bosque de Igueldo, mesa de centro en mármol y escalera iluminada junto al patio de bambú.',
    category: 'interiores',
    aspect: 'wide',
  },
  dormitorio1: {
    id: 'dormitorio1',
    src: '/assets/aistudio/Dormitorio1-scaled_6a49cfec.webp',
    fallbackSrc: '/assets/aistudio/Dormitorio2-scaled_07bc355a.webp',
    title: 'Suite Principal Panorámica',
    space: 'Planta Primera · Dormitorio 01',
    elevation: '+15.0 m',
    description:
      'Suite principal orientada al horizonte de Donostia con ventanal panorámico, cabecero acanalado retroiluminado, tonos arena serenos y roble en espiga.',
    category: 'suites',
    aspect: 'landscape',
  },
  dormitorio2: {
    id: 'dormitorio2',
    src: '/assets/aistudio/Dormitorio2-scaled_07bc355a.webp',
    fallbackSrc: '/assets/aistudio/Dormitorio1-scaled_6a49cfec.webp',
    title: 'Suite del Patio de Bambú',
    space: 'Planta Jardín · Dormitorio 02',
    elevation: '+6.0 m',
    description:
      'Dormitorio sereno con lavabo suspendido en piedra y madera, ventanal hacia las palmeras exteriores y vista directa al patio interior acristalado de bambú.',
    category: 'suites',
    aspect: 'landscape',
  },
  gym1: {
    id: 'gym1',
    src: '/assets/aistudio/Gym1-scaled_ff6827a7.webp',
    fallbackSrc: '/assets/aistudio/Dormitorio2-scaled_07bc355a.webp',
    title: 'Gimnasio & Wellness Privado',
    space: 'Planta Semisótano · Patio Central',
    elevation: '+6.0 m',
    description:
      'Espacio de entrenamiento y bienestar revestido en madera acanalada y articulado en torno al jardín interior de bambú bañado por luz natural cenital.',
    category: 'suites',
    aspect: 'landscape',
  },
  garaje: {
    id: 'garaje',
    src: '/assets/aistudio/Garaje-scaled_a4fae49e.webp',
    fallbackSrc: '/assets/aistudio/Dron2-scaled_80117356.webp',
    title: 'Garaje Subterráneo Boutique',
    space: 'Nivel Acceso Rodado · Sótano',
    elevation: '+0.0 m',
    description:
      'Acceso privado excavado bajo el muro de piedra con estética de galería, techos y paredes de madera oscura e iluminación LED lineal vertical.',
    category: 'entorno',
    aspect: 'wide',
  },
  barbacoa1: {
    id: 'barbacoa1',
    src: '/assets/aistudio/Barbacoa1-scaled_4f2c2f0f.webp',
    fallbackSrc: '/assets/aistudio/Barbacoa2-scaled_50d9fe35.webp',
    title: 'Pabellón Exterior & Pérgola',
    space: 'Zona Mirador Este · Escalinata',
    elevation: '+14.0 m',
    description:
      'Pabellón minimalista blanco con pérgola y zona de barbacoa elevado sobre la pradera privada, conectado por una escalinata tallada en piedra rústica.',
    category: 'entorno',
    aspect: 'landscape',
  },
  barbacoa2: {
    id: 'barbacoa2',
    src: '/assets/aistudio/Barbacoa2-scaled_50d9fe35.webp',
    fallbackSrc: '/assets/aistudio/Barbacoa1-scaled_4f2c2f0f.webp',
    title: 'Perspectiva desde el Pabellón Barbacoa',
    space: 'Recorrido Paisajístico · Barra Exterior',
    elevation: '+16.0 m',
    description:
      'Contraplano arquitectónico desde el pabellón exterior con barra y comedor al aire libre observando el escalonamiento pétreo y vegetal de ambas villas.',
    category: 'entorno',
    aspect: 'landscape',
  },
};

export interface SpatialAct {
  id: string;
  roman: string;
  cota: string;
  chapter: string;
  headline: string;
  subtitle: string;
  specLabel: string;
  specValue: string;
  orientation: string;
  render: RenderAsset;
  secondaryRender?: RenderAsset;
}

export const SPATIAL_ACTS: SpatialAct[] = [
  {
    id: 'acto-1',
    roman: 'Acto I',
    cota: 'Cota +18m',
    chapter: 'Volumetría',
    headline: 'Piedra, madera y horizonte',
    subtitle:
      'Dos cuerpos puros de piedra caliza gris y madera termotratada levitan sobre un potente zócalo de mampostería que ancla la arquitectura a la roca de Igueldo.',
    specLabel: 'Envolvente',
    specValue: 'Piedra gris gran formato · Mampostería natural',
    orientation: 'Alzado Sur-Suroeste',
    render: RENDERS.dron2,
  },
  {
    id: 'acto-2',
    roman: 'Acto II',
    cota: 'Cota +12m',
    chapter: 'Agua & Luz',
    headline: 'Piscinas infinity suspendidas sobre la ladera',
    subtitle:
      'Láminas de agua de borde acristalado que prolongan el salón hacia el paisaje atlántico, fundiendo reflejo, brisa y solárium privado.',
    specLabel: 'Lámina de agua',
    specValue: 'Frente panorámico de vidrio laminar · Desbordante',
    orientation: 'Exposición solar 270°',
    render: RENDERS.piscina2,
  },
  {
    id: 'acto-3',
    roman: 'Acto III',
    cota: 'Cota +9m',
    chapter: 'Corazón de la Casa',
    headline: 'Mármol verde, roble en espiga y calma orgánica',
    subtitle:
      'Una secuencia fluida de salón, comedor y cocina de autor donde la piedra natural veteada y la madera de roble dialogan con el bosque exterior sin barreras.',
    specLabel: 'Interiorismo',
    specValue: 'Isla en piedra natural · Roble en espiga francesa',
    orientation: 'Planta Noble · 148 m² diáfanos',
    render: RENDERS.cocina1,
  },
  {
    id: 'acto-4',
    roman: 'Acto IV',
    cota: 'Cota +6m',
    chapter: 'El Pulmón de Bambú',
    headline: 'Un patio acristalado que lleva el bosque al interior',
    subtitle:
      'Un núcleo bioclimático de triple altura introduce luz cenital y vegetación de bambú hasta el corazón del gimnasio wellness y las suites de planta jardín.',
    specLabel: 'Núcleo Verde',
    specValue: 'Atrio acristalado cenital · Wellness & Suites',
    orientation: 'Luz natural zenital 360°',
    render: RENDERS.gym1,
    secondaryRender: RENDERS.dormitorio2,
  },
  {
    id: 'acto-5',
    roman: 'Acto V',
    cota: 'Cota +0m',
    chapter: 'Llegada Privada',
    headline: 'Acceso subterráneo de estética galería',
    subtitle:
      'Transición silenciosa desde el Paseo de Igueldo hacia un garaje boutique revestido en madera oscura con iluminación arquitectónica lineal y ascensor privado.',
    specLabel: 'Acceso Privado',
    specValue: '4 plazas por villa · Cargador EV · Ascensor directo',
    orientation: 'Cota rasante · Paseo de Igueldo 84',
    render: RENDERS.garaje,
  },
];

export interface MaterialItem {
  id: string;
  index: string;
  name: string;
  origin: string;
  room: string;
  cota: string;
  finish: string;
  description: string;
  swatchStyle: string;
  accentHex: string;
  render: RenderAsset;
}

export const MATERIALS: MaterialItem[] = [
  {
    id: 'mamposteria',
    index: '01',
    name: 'Mampostería de Piedra Natural',
    origin: 'Cantera Cantábrica · Colocación artesanal',
    room: 'Basamento Estructural y Escalinatas Exteriores',
    cota: 'Cota +0m a +12m',
    finish: 'Acabado rústico concertado en junta seca',
    description:
      'Construye la topografía artificial que integra las villas en la colina, ofreciendo masa térmica, permanencia y diálogo directo con el terreno de Igueldo.',
    swatchStyle:
      'radial-gradient(circle at 25% 30%, #7d776a 0%, #585348 45%, #37342e 100%)',
    accentHex: '#8C8475',
    render: RENDERS.dron2,
  },
  {
    id: 'piedra-gris',
    index: '02',
    name: 'Piedra Gris Gran Formato',
    origin: 'Corte calibrado · Fachada ventilada',
    room: 'Volúmenes Superiores y Marcos de Terraza',
    cota: 'Cota +12m a +18m',
    finish: 'Apomazado mate antideslizante de baja porosidad',
    description:
      'Piezas de gran formato con despiece ortogonal milimétrico que otorgan ligereza mineral y pureza geométrica a los voladizos superiores.',
    swatchStyle:
      'linear-gradient(135deg, #9fa4a6 0%, #7c8285 50%, #5b6063 100%)',
    accentHex: '#9FA4A6',
    render: RENDERS.dron1,
  },
  {
    id: 'marmol-verde',
    index: '03',
    name: 'Mármol Verde Veteado',
    origin: 'Bloque seleccionado a libro abierto',
    room: 'Cocina de Autor, Isla Central y Encimeras',
    cota: 'Cota +9m',
    finish: 'Satinado táctil con protección hidro-oleófuga',
    description:
      'Vetas orgánicas profundas que conectan visualmente la arquitectura interior con el verde atlántico del jardín de bambú y las copas de Igueldo.',
    swatchStyle:
      'radial-gradient(ellipse at 30% 20%, #647c69 0%, #3d5242 52%, #202d23 100%)',
    accentHex: '#4E6352',
    render: RENDERS.cocina1,
  },
  {
    id: 'roble-espiga',
    index: '04',
    name: 'Roble Natural en Espiga',
    origin: 'Madera europea certificada FSC',
    room: 'Salón Principal, Suites y Carpintería Interior',
    cota: 'Cota +6m a +15m',
    finish: 'Aceitado natural mate con cepillado suave',
    description:
      'Pavimento en espiga de gran calidez acústica y visual, complementado con paneles acanalados de roble y contraventanas en madera oscura.',
    swatchStyle:
      'repeating-linear-gradient(45deg, #9b7e58 0px, #9b7e58 14px, #856a47 14px, #856a47 28px)',
    accentHex: '#B89B72',
    render: RENDERS.dormitorio1,
  },
];

export interface FloorPlanLevel {
  id: string;
  code: string;
  name: string;
  cota: string;
  surfaceBuilt: string;
  surfaceExterior: string;
  summary: string;
  rooms: { name: string; area: string }[];
}

export const FLOOR_LEVELS: FloorPlanLevel[] = [
  {
    id: 'cubierta',
    code: 'N+4',
    name: 'Cubierta Solárium',
    cota: '+18.0 m',
    surfaceBuilt: '24 m²',
    surfaceExterior: '112 m²',
    summary:
      'Plataforma mirador panorámica orientada a la bahía y al monte Igueldo con salón exterior, barra chill-out y previsión de jacuzzi.',
    rooms: [
      { name: 'Solárium Panorámico', area: '78.4 m²' },
      { name: 'Lounge Exterior & Barra', area: '33.6 m²' },
      { name: 'Núcleo Escalera & Ascensor', area: '18.2 m²' },
      { name: 'Lucernario Patio Bambú', area: '14.5 m²' },
    ],
  },
  {
    id: 'primera',
    code: 'N+3',
    name: 'Planta Primera · Suites',
    cota: '+15.0 m',
    surfaceBuilt: '164 m²',
    surfaceExterior: '38 m²',
    summary:
      'Zona de noche con Master Suite en esquina acristalada, vestidor de roble, baño escultórico y dos dormitorios en suite con terrazas privadas.',
    rooms: [
      { name: 'Master Suite & Vestidor', area: '56.0 m²' },
      { name: 'Suite 02 Orientación Sur', area: '32.4 m²' },
      { name: 'Suite 03 Vista Bosque', area: '29.8 m²' },
      { name: 'Terrazas Voladas', area: '38.0 m²' },
    ],
  },
  {
    id: 'baja',
    code: 'N+2',
    name: 'Planta Noble · Día & Piscina',
    cota: '+9.0 m',
    surfaceBuilt: '192 m²',
    surfaceExterior: '145 m²',
    summary:
      'Gran espacio abierto de salón, comedor y cocina de autor articulado en torno al patio de bambú, volcado a la terraza principal y la piscina infinity.',
    rooms: [
      { name: 'Salón – Comedor Panorámico', area: '84.2 m²' },
      { name: 'Cocina de Autor con Isla', area: '36.5 m²' },
      { name: 'Terraza & Piscina Infinity', area: '145.0 m²' },
      { name: 'Patio Interior de Bambú', area: '22.0 m²' },
    ],
  },
  {
    id: 'semisotano',
    code: 'N+1',
    name: 'Planta Jardín · Wellness',
    cota: '+6.0 m',
    surfaceBuilt: '148 m²',
    surfaceExterior: '28 m²',
    summary:
      'Nivel íntimo iluminado por el atrio de bambú: gimnasio privado, sauna finlandesa, suite de invitados y lavandería técnica.',
    rooms: [
      { name: 'Gimnasio & Zona Wellness', area: '52.0 m²' },
      { name: 'Suite de Invitados', area: '34.5 m²' },
      { name: 'Sala Multimedia / Bodega', area: '38.2 m²' },
      { name: 'Cuarto Técnico & Lavandería', area: '23.3 m²' },
    ],
  },
  {
    id: 'garaje',
    code: 'N0',
    name: 'Planta Garaje · Acceso',
    cota: '+0.0 m',
    surfaceBuilt: '136 m²',
    surfaceExterior: '42 m²',
    summary:
      'Llegada subterránea privada desde Paseo de Igueldo 84 con estética de galería para 4 vehículos, vestíbulo acristalado y ascensor a todas las plantas.',
    rooms: [
      { name: 'Garaje Galería (4 plazas)', area: '98.5 m²' },
      { name: 'Vestíbulo & Ascensor Privado', area: '19.0 m²' },
      { name: 'Trastero & Equipamiento Deportivo', area: '18.5 m²' },
      { name: 'Acceso Peatonal & Rampa', area: '42.0 m²' },
    ],
  },
];

export interface MetricItem {
  id: string;
  value: number;
  suffix: string;
  label: string;
  detail: string;
}

export const PROMOTION_METRICS: MetricItem[] = [
  {
    id: 'viviendas',
    value: 2,
    suffix: '',
    label: 'Viviendas Unifamiliares',
    detail: 'Obra nueva en Paseo de Igueldo 84',
  },
  {
    id: 'vendida',
    value: 100,
    suffix: '%',
    label: 'Promoción Vendida',
    detail: 'Adjudicación íntegra sobre plano',
  },
  {
    id: 'financiada',
    value: 100,
    suffix: '%',
    label: 'Obra Financiada',
    detail: 'Estructura financiera completada',
  },
  {
    id: 'rentabilidad',
    value: 10,
    suffix: '%',
    label: 'Rentabilidad Anual',
    detail: 'Objetivo de retorno inversor',
  },
  {
    id: 'plazo',
    value: 30,
    suffix: ' meses',
    label: 'Plazo de Ejecución',
    detail: 'Desarrollo integral llave en mano',
  },
];

export const SECTION_ANCHORS = [
  { id: 'hero', label: 'Inicio', cota: '+42m' },
  { id: 'recorrido', label: 'Recorrido', cota: '+18m' },
  { id: 'maqueta-3d', label: 'Maqueta 3D', cota: '+12m' },
  { id: 'planos', label: 'Planos', cota: '+9m' },
  { id: 'galeria', label: 'Galería', cota: '+6m' },
  { id: 'materialidad', label: 'Materiales', cota: '+3m' },
  { id: 'metricas', label: 'Promoción', cota: '0m' },
] as const;
