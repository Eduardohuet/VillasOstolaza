import { RENDERS, type RenderAsset } from './projectData';

/**
 * Constante global de calibración para la escala CAD 1:81.
 * Ancho físico de la lámina base A3 (viewBox 1190.55 pt) exportada desde CAD en mm.
 * Ejemplos: 420 para A3, 297 para A4.
 * Ajustable en vivo desde el panel "Calibrar Puntos" del visor de planos.
 */
export const SHEET_WIDTH_MM = 420; // Ancho de la lámina exportada en mm (ej. 420 para A3, 297 para A4)
export const CAD_SCALE_DENOMINATOR = 81;
export const BASE_A3_VIEWBOX_WIDTH = 1190.55;

export interface CadHotspot {
  id: string;
  code: string;
  name: string;
  villaLabel: string;
  area: string;
  /** Coordenadas normalizadas en % (0-100) dentro del viewBox exacto del plano SVG */
  x: number;
  y: number;
  render: RenderAsset;
  description: string;
  materials: string[];
}

export interface CadFloorLevel {
  id: 'garaje' | 'semisotano' | 'baja' | 'primera' | 'cubierta';
  shortLabel: string;
  title: string;
  subtitle: string;
  code: string;
  cota: string;
  /** Rutas de carga ordenadas por prioridad (archivo real subido + alias en /planos/) */
  svgUrls: string[];
  fileNameLabel: string;
  surfaceBuilt: string;
  surfaceExterior: string;
  summary: string;
  hotspots: CadHotspot[];
}

export const CAD_FLOORPLANS: CadFloorLevel[] = [
  {
    id: 'garaje',
    shortLabel: 'Sótano',
    title: 'Planta Sótano · Garaje Boutique',
    subtitle: 'Acceso rodado Paseo de Igueldo 84 · 4 plazas privadas por villa',
    code: 'N-2',
    cota: '+59.00 m (0.0 m rasante)',
    svgUrls: [
      '/assets/aistudio/plano_garaje_a0768c16.svg',
      '/planos/plano_garaje.svg',
    ],
    fileNameLabel: 'plano_garaje.svg',
    surfaceBuilt: '167,56 m²',
    surfaceExterior: 'Rampa Privada',
    summary:
      'Basamento excavado bajo la ladera de Igueldo con doble garaje boutique (54,50 m² por vivienda), distribuidores independientes, almacén y vestíbulos de conexión vertical directa con ascensor.',
    hotspots: [
      {
        id: 'garaje-villa-a',
        code: '01',
        name: 'Garaje Boutique · Villa A',
        villaLabel: 'Villa A · Oeste',
        area: '54,50 m²',
        x: 26.2,
        y: 52.8,
        render: RENDERS.garaje,
        description:
          'Garaje subterráneo de estética galería revestido en madera oscura acanalada con iluminación LED lineal vertical, capacidad holgada para 2 vehículos de gran formato y preinstalación EV.',
        materials: ['Madera oscura acanalada', 'Pavimento mineral continuo', 'LED lineal vertical'],
      },
      {
        id: 'garaje-villa-b',
        code: '02',
        name: 'Garaje Boutique · Villa B',
        villaLabel: 'Villa B · Este',
        area: '54,50 m²',
        x: 73.8,
        y: 52.8,
        render: RENDERS.garaje,
        description:
          'Espacio gemelo de estacionamiento privado con maniobra limpia desde la cota +59.00 m, acceso directo al vestíbulo del ascensor y puerta motorizada integrada en la mampostería.',
        materials: ['Mampostería exterior', 'Carpintería oscura oculta', 'Carga vehículo eléctrico'],
      },
      {
        id: 'vestibulo-nucleo-a',
        code: '03',
        name: 'Vestíbulo & Ascensor Villa A',
        villaLabel: 'Núcleo Vertical A',
        area: '17,62 m²',
        x: 44.2,
        y: 35.0,
        render: RENDERS.salon4,
        description:
          'Núcleo de llegada peatonal desde el garaje (vestíbulo 4,37 m² + distribuidor 17,62 m²) que enlaza por ascensor privado y escalera retroiluminada con todas las plantas.',
        materials: ['Ascensor privado sin cuarto', 'Iluminación indirecta', 'Piedra caliza mate'],
      },
      {
        id: 'vestibulo-nucleo-b',
        code: '04',
        name: 'Vestíbulo & Distribuidor Villa B',
        villaLabel: 'Núcleo Vertical B',
        area: '12,24 m²',
        x: 67.2,
        y: 35.0,
        render: RENDERS.dron2,
        description:
          'Acceso vertical exclusivo para la Villa B (vestíbulo 4,27 m² + distribuidor 7,97 m²) bajo el zócalo de mampostería de piedra natural cantábrica.',
        materials: ['Piedra natural cantábrica', 'Vidrio de seguridad', 'Acero cepillado oscuro'],
      },
    ],
  },
  {
    id: 'semisotano',
    shortLabel: 'Semisótano',
    title: 'Planta Semisótano · Wellness & Suites Jardín',
    subtitle: 'Gimnasios privados, patio de bambú y dormitorios en basamento',
    code: 'N-1',
    cota: '+6.0 m',
    svgUrls: [
      '/assets/aistudio/plano_planta1_e412826e.svg',
      '/planos/plano_planta1.svg',
    ],
    fileNameLabel: 'plano_planta1.svg',
    surfaceBuilt: '214,30 m²',
    surfaceExterior: 'Jardín Ladera',
    summary:
      'Nivel íntimo integrado en el zócalo pétreo: gimnasios privados junto al atrio de luz cenital, lavaderos, cuartos de instalaciones y suites jardín (Dormitorios 3 y 4 con baños propios).',
    hotspots: [
      {
        id: 'gym-villa-a',
        code: '01',
        name: 'Gimnasio & Wellness · Villa A',
        villaLabel: 'Villa A · Oeste',
        area: '11,63 m²',
        x: 31.8,
        y: 50.2,
        render: RENDERS.gym1,
        description:
          'Espacio de entrenamiento y bienestar revestido en roble acanalado y articulado junto al jardín interior de bambú, recibiendo luz natural cenital directa.',
        materials: ['Roble natural acanalado', 'Tarima en espiga', 'Vidrio laminar acústico'],
      },
      {
        id: 'dormitorio-3-a',
        code: '02',
        name: 'Dormitorio 3 · Suite Jardín A',
        villaLabel: 'Villa A · Fachada Sur',
        area: '14,20 m²',
        x: 34.2,
        y: 71.2,
        render: RENDERS.dormitorio2,
        description:
          'Dormitorio en planta semisótano con grandes ventanales enmarcados en el muro de mampostería natural y baño privado de 4,53 m².',
        materials: ['Roble europeo en espiga', 'Lavabo suspendido piedra', 'Mampostería exterior'],
      },
      {
        id: 'dormitorio-4-a',
        code: '03',
        name: 'Dormitorio 4 & Baño · Villa A',
        villaLabel: 'Villa A · Fachada Sur',
        area: '15,25 m²',
        x: 43.8,
        y: 71.2,
        render: RENDERS.dormitorio1,
        description:
          'Segunda suite en nivel jardín orientada al sur con acceso a baño completo de 4,82 m² y salida hacia los jardines perimetrales.',
        materials: ['Carpintería lacada arena', 'Piedra caliza cepillada', 'Iluminación cálida 2700K'],
      },
      {
        id: 'gym-villa-b',
        code: '04',
        name: 'Gimnasio Privado · Villa B',
        villaLabel: 'Villa B · Este',
        area: '8,43 m²',
        x: 62.6,
        y: 58.2,
        render: RENDERS.gym1,
        description:
          'Zona wellness privada de Villa B con aseo anexo (2,83 m²), lavadero independiente (3,24 m²) y distribuidor amplio de 26,17 m².',
        materials: ['Madera natural de roble', 'Revestimiento acústico', 'Vidrio de alta transparencia'],
      },
      {
        id: 'dormitorio-3-b',
        code: '05',
        name: 'Dormitorio 3 & Vestidor · Villa B',
        villaLabel: 'Villa B · Fachada Sur',
        area: '17,41 m²',
        x: 61.5,
        y: 68.8,
        render: RENDERS.dormitorio2,
        description:
          'Amplia suite exterior de 17,41 m² con baño privado (4,82 m²) complementada por el Dormitorio 4 (11,23 m²) con vestidor de 8,12 m².',
        materials: ['Roble en espiga francesa', 'Piedra natural', 'Armarios integrados a medida'],
      },
    ],
  },
  {
    id: 'baja',
    shortLabel: 'Planta Baja',
    title: 'Planta Baja · Día, Cocina & Piscinas Infinity',
    subtitle: 'Espacio diáfano Cocina-Estar-Comedor, terrazas y láminas desbordantes',
    code: 'N0',
    cota: '+60.60 m (+9.0 m)',
    svgUrls: [
      '/assets/aistudio/plano_planta_baja_bfa89ddd.svg',
      '/planos/plano_baja.svg',
    ],
    fileNameLabel: 'plano_planta_baja.svg',
    surfaceBuilt: '115,98 m²',
    surfaceExterior: '136,14 m² + Piscinas',
    summary:
      'Planta noble abierta al horizonte de Donostia: grandes espacios diáfanos de Cocina–Estar–Comedor (43,12 m² en Villa A y 47,04 m² en Villa B), terrazas panorámicas (73,69 m² y 62,45 m²) y piscinas infinity.',
    hotspots: [
      {
        id: 'cocina-estar-a',
        code: '01',
        name: 'Cocina · Estar · Comedor (Villa A)',
        villaLabel: 'Villa A · Planta Noble',
        area: '43,12 m²',
        x: 32.8,
        y: 33.6,
        render: RENDERS.cocina1,
        description:
          'Gran espacio diáfano con isla acanalada, frente en mármol verde veteado a libro abierto, comedor panorámico junto al atrio de bambú y salón de doble altura.',
        materials: ['Mármol verde veteado', 'Isla acanalada a medida', 'Roble natural en espiga'],
      },
      {
        id: 'terraza-villa-a',
        code: '02',
        name: 'Terraza Panorámica · Villa A',
        villaLabel: 'Villa A · Solárium Día',
        area: '73,69 m²',
        x: 33.2,
        y: 63.0,
        render: RENDERS.salon1,
        description:
          'Extensión natural del comedor hacia el paisaje de Igueldo y Donostia, pavimentada en piedra caliza antideslizante de gran formato.',
        materials: ['Piedra caliza gran formato', 'Barandilla vidrio sin marco', 'Porche sombreado'],
      },
      {
        id: 'piscina-infinity-a',
        code: '03',
        name: 'Piscina Infinity · Villa A',
        villaLabel: 'Villa A · Borde Acristalado',
        area: 'Lámina Desbordante',
        x: 26.1,
        y: 73.4,
        render: RENDERS.piscina2,
        description:
          'Piscina infinity suspendida sobre el basamento de piedra con frente frontal de vidrio laminar y revestimiento en gresite tono verde atlántico.',
        materials: ['Frente de vidrio laminar', 'Gresite verde esmeralda', 'Coronación piedra natural'],
      },
      {
        id: 'piscina-infinity-b',
        code: '04',
        name: 'Piscina Infinity · Villa B',
        villaLabel: 'Villa B · Borde Acristalado',
        area: 'Lámina Desbordante',
        x: 51.3,
        y: 77.1,
        render: RENDERS.piscina2,
        description:
          'Lámina de agua desbordante orientada al sur-sureste junto a la terraza principal de 62,45 m², prolongando las vistas del salón hacia la bahía.',
        materials: ['Vidrio estructural', 'Piedra caliza apomazada', 'Iluminación subacuática LED'],
      },
      {
        id: 'cocina-estar-b',
        code: '05',
        name: 'Cocina · Estar · Comedor (Villa B)',
        villaLabel: 'Villa B · Planta Noble',
        area: '47,04 m²',
        x: 65.8,
        y: 56.5,
        render: RENDERS.salon3,
        description:
          'Planta de día de 47,04 m² con chimenea arquitectónica, carpinterías correderas ocultas de suelo a techo y conexión visual continua con el bosque.',
        materials: ['Piedra natural mineral', 'Carpintería minimalista', 'Ebanistería en roble'],
      },
      {
        id: 'pabellon-exterior-entorno',
        code: '06',
        name: 'Terraza & Jardín Este (Villa B)',
        villaLabel: 'Villa B · Acceso Pabellón',
        area: '62,45 m²',
        x: 62.0,
        y: 78.6,
        render: RENDERS.barbacoa1,
        description:
          'Plataforma exterior soleada que conecta la planta de día con el recorrido ajardinado hacia el pabellón minimalista de barbacoa y pérgola de lamas.',
        materials: ['Pérgola de lamas blancas', 'Mampostería rústica', 'Pradera autóctona'],
      },
    ],
  },
  {
    id: 'primera',
    shortLabel: 'Planta Primera',
    title: 'Planta Primera · Suites Panorámicas',
    subtitle: 'Volúmenes en voladizo · Master Suites, vestidores y dobles alturas',
    code: 'N+1',
    cota: '+15.0 m',
    svgUrls: [
      '/assets/aistudio/plano_planta2_b776f4f7.svg',
      '/planos/plano_primera.svg',
    ],
    fileNameLabel: 'plano_planta2.svg',
    surfaceBuilt: '124,62 m²',
    surfaceExterior: 'Dobles Alturas & Logias',
    summary:
      'Planta noche alojada en los volúmenes superiores de piedra gris y madera oscura: Dormitorios principales (18,46 m² y 18,31 m²), Dormitorios 2 con vestidor y baño en suite, vacíos de doble altura y patios de bambú.',
    hotspots: [
      {
        id: 'master-suite-a',
        code: '01',
        name: 'Dormitorio 1 · Master Suite A',
        villaLabel: 'Villa A · Fachada Sur',
        area: '18,46 m²',
        x: 17.5,
        y: 49.5,
        render: RENDERS.dormitorio1,
        description:
          'Suite principal orientada al horizonte de Donostia con ventanal panorámico, cabecero acanalado retroiluminado y baño privado de 5,21 m².',
        materials: ['Cabecero acanalado LED', 'Roble natural en espiga', 'Vidrio bajo emisivo'],
      },
      {
        id: 'dormitorio-2-a',
        code: '02',
        name: 'Dormitorio 2 & Vestidor · Villa A',
        villaLabel: 'Villa A · Vista Bosque',
        area: '11,51 m²',
        x: 26.2,
        y: 32.5,
        render: RENDERS.dormitorio2,
        description:
          'Dormitorio en suite acompañado de vestidor independiente (3,75 m²) y baño completo (6,81 m²) con vistas al bosque de Igueldo y al patio de bambú.',
        materials: ['Vestidor en roble cálido', 'Piedra natural cepillada', 'Grifería bronce cepillado'],
      },
      {
        id: 'doble-altura-a',
        code: '03',
        name: 'Vacío Doble Altura · Villa A',
        villaLabel: 'Villa A · Sobre Salón',
        area: 'Doble Altura',
        x: 16.5,
        y: 32.0,
        render: RENDERS.salon4,
        description:
          'Vacío espacial sobre el salón de planta baja que amplifica la altura libre a más de 6 metros y baña de luz natural ambos niveles.',
        materials: ['Barandilla vidrio laminar', 'Piedra gris gran formato', 'Luminaria escultórica'],
      },
      {
        id: 'patio-bambu-p1',
        code: '04',
        name: 'Atrio Acristalado de Bambú',
        villaLabel: 'Núcleo Bioclimático A',
        area: 'Luz Cenital',
        x: 29.3,
        y: 46.3,
        render: RENDERS.salon1,
        description:
          'Patio interior acristalado de triple altura que atraviesa la planta noche llevando las copas de bambú y luz zenital al distribuidor de 10,48 m².',
        materials: ['Vidrio estructural continuo', 'Bambú natural vivo', 'Perfil oculto anodizado'],
      },
      {
        id: 'master-suite-b',
        code: '05',
        name: 'Dormitorio 1 · Master Suite B',
        villaLabel: 'Villa B · Fachada Sur',
        area: '18,31 m²',
        x: 66.8,
        y: 69.2,
        render: RENDERS.dormitorio1,
        description:
          'Suite principal de Villa B con baño privado de 5,28 m², gran frente acristalado al sur y protección solar bajo el voladizo de piedra gris.',
        materials: ['Madera termotratada exterior', 'Piedra gris calibrada', 'Roble europeo aceitado'],
      },
      {
        id: 'dormitorio-2-b',
        code: '06',
        name: 'Dormitorio 2 & Baño · Villa B',
        villaLabel: 'Villa B · Zona Este',
        area: '10,71 m²',
        x: 67.6,
        y: 56.8,
        render: RENDERS.dormitorio2,
        description:
          'Suite complementaria con vestidor propio (3,50 m²), baño de 5,06 m² y conexión al distribuidor panorámico de 16,49 m².',
        materials: ['Roble natural', 'Lavabo tallado en piedra', 'Carpintería oculta de techo'],
      },
    ],
  },
  {
    id: 'cubierta',
    shortLabel: 'Cubierta',
    title: 'Planta Cubierta · Solárium Rooftop',
    subtitle: 'Terrazas mirador 270°, lucernarios de bambú y accesos privados',
    code: 'N+2',
    cota: '+18.0 m (+42m s.n.m.)',
    svgUrls: [
      '/assets/aistudio/plano_rooftop_783ca07f.svg',
      '/planos/plano_cubierta.svg',
    ],
    fileNameLabel: 'plano_rooftop.svg',
    surfaceBuilt: 'Núcleos Acceso',
    surfaceExterior: '224,00 m² Soláriums',
    summary:
      'Plataformas mirador transitables en la cota más alta de ambas viviendas con solárium panorámico, zona chill-out, brocales de lucernario sobre los patios de bambú y vistas 270° sobre Donostia.',
    hotspots: [
      {
        id: 'solarium-villa-a',
        code: '01',
        name: 'Solárium Panorámico · Villa A',
        villaLabel: 'Villa A · Mirador Bahía',
        area: '112,00 m²',
        x: 18.2,
        y: 44.8,
        render: RENDERS.rooftop2,
        description:
          'Terraza en cubierta rodeada de barandillas de vidrio sin marco con vistas abiertas al skyline de Donostia–San Sebastián y el cinturón montañoso.',
        materials: ['Porcelánico técnico exterior', 'Barandilla vidrio templado', 'Mobiliario náutico'],
      },
      {
        id: 'chillout-villa-a',
        code: '02',
        name: 'Zona Chill-Out & Barra · Villa A',
        villaLabel: 'Villa A · Cota Bosque',
        area: 'Lounge Exterior',
        x: 20.5,
        y: 28.5,
        render: RENDERS.rooftop1,
        description:
          'Espacio de reunión en altura arropado por las copas del monte Igueldo, con camas balinesas, barra de diseño minimalista y zona de estar.',
        materials: ['Acero tono corten', 'Barra blanca arquitectónica', 'Fibras naturales exteriores'],
      },
      {
        id: 'lucernario-bambu-a',
        code: '03',
        name: 'Lucernario Patio Bambú · Villa A',
        villaLabel: 'Villa A · Captación Cenital',
        area: 'Lucernario',
        x: 27.0,
        y: 43.6,
        render: RENDERS.rooftop1,
        description:
          'Apertura cenital protegida por peto perimetral que introduce luz natural vertical directa a través de las cuatro plantas de la vivienda.',
        materials: ['Vidrio de seguridad laminado', 'Remate metálico bronce/óxido', 'Junta estanca oculta'],
      },
      {
        id: 'solarium-villa-b',
        code: '04',
        name: 'Solárium Panorámico · Villa B',
        villaLabel: 'Villa B · Mirador Este',
        area: '112,00 m²',
        x: 64.5,
        y: 66.5,
        render: RENDERS.dron1,
        description:
          'Cubierta transitable de la Villa B escalonada sobre la pendiente de Igueldo, con máxima privacidad visual y orientación sur-sureste.',
        materials: ['Piedra gris gran formato', 'Barandilla de vidrio', 'Iluminación perimetral rasante'],
      },
      {
        id: 'lucernario-bambu-b',
        code: '05',
        name: 'Lucernario & Acceso · Villa B',
        villaLabel: 'Villa B · Núcleo Rooftop',
        area: 'Lucernario + Escalera',
        x: 76.3,
        y: 65.1,
        render: RENDERS.barbacoa2,
        description:
          'Desembarco directo desde la escalera interior junto al lucernario del patio de bambú y perspectiva elevada hacia el pabellón barbacoa.',
        materials: ['Vidrio laminar control solar', 'Pavimento flotante piedra', 'Remate en acero lacado'],
      },
    ],
  },
];
