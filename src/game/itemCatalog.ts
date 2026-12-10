import { getItemDef, ITEMS, RECIPES } from './gameData';
import {
  FURNACE_FUEL_SECONDS,
  FURNACE_SMELT_RECIPES,
  isModularBlockItem,
  isPlaceableWorkstationItem,
} from './minecraftProgression';

export type ItemCategoryLabel =
  | 'Material'
  | 'Mineral'
  | 'Cultivo'
  | 'Herramienta'
  | 'Arma'
  | 'Armadura'
  | 'Comida'
  | 'Poción'
  | 'Estación'
  | 'Bloque'
  | 'Iluminación'
  | 'Pieza Mecánica'
  | 'Munición';

export interface ItemCatalogMeta {
  category: ItemCategoryLabel;
  era: 1 | 2 | 3 | 4;
  desc: string;
  purpose: string;
  handAction: string;
}

export interface ResolvedItemInfo extends ItemCatalogMeta {
  id: string;
  name: string;
  stats: string[];
  usedIn: string[];
  smeltsInto?: string;
  fuelSeconds?: number;
  edible?: { hp: number; morale: number; verb: 'Comer' | 'Beber'; extra?: string };
}

export const EDIBLE_ITEM_STATS: Record<
  string,
  { hp: number; morale: number; verb: 'Comer' | 'Beber'; extra?: string }
> = {
  pan: { hp: 28, morale: 8, verb: 'Comer' },
  bayas: { hp: 12, morale: 4, verb: 'Comer' },
  hongo: { hp: 10, morale: 2, verb: 'Comer' },
  miel: { hp: 14, morale: 6, verb: 'Comer' },
  pescado: { hp: 16, morale: 4, verb: 'Comer' },
  queso: { hp: 20, morale: 6, verb: 'Comer' },
  jugo_bayas: { hp: 18, morale: 8, verb: 'Beber' },
  sopa_hongos: { hp: 36, morale: 12, verb: 'Comer' },
  pastel_miel: { hp: 48, morale: 18, verb: 'Comer' },
  pocion_vida: { hp: 65, morale: 8, verb: 'Beber' },
  elixir_velocidad: { hp: 15, morale: 6, verb: 'Beber', extra: '+28% Vel (45s)' },
  tonico_fuerza: { hp: 15, morale: 6, verb: 'Beber', extra: '+35% Fuerza (45s)' },
};

const CATALOG_DATA: Record<string, ItemCatalogMeta> = {
  // --- Materiales básicos y cultivos ---
  madera: {
    category: 'Material',
    era: 1,
    desc: 'Tronco recién talado de los bosques del reino.',
    purpose: 'Se transforma en Tablones (2×2), combustible de Horno y base de cabañas, puentes y empalizadas.',
    handAction: 'Material de crafteo y construcción (también sirve como combustible en el Horno).',
  },
  madera_sakura: {
    category: 'Material',
    era: 1,
    desc: 'Madera aromática de cerezo imperial con vetas rosadas.',
    purpose: 'Recurso exótico del bioma de cerezos; sirve como madera fina para construcción y ofrendas.',
    handAction: 'Material ornamental y combustible de emergencia.',
  },
  madera_ebano: {
    category: 'Material',
    era: 2,
    desc: 'Madera oscura y muy densa de bosques sombríos.',
    purpose: 'Refuerza estructuras y sirve como material noble de carpintería y armas.',
    handAction: 'Material de construcción y crafteo.',
  },
  bambu: {
    category: 'Cultivo',
    era: 1,
    desc: 'Tallo ligero, flexible y de crecimiento rápido.',
    purpose: 'Se usa para crafteo ligero, palos, fibras y construcciones costeras.',
    handAction: 'Material vegetal para crafteo.',
  },
  tablones: {
    category: 'Material',
    era: 1,
    desc: 'Madera aserrada en tablas listas para carpintería.',
    purpose: 'Imprescindible para crear Palos, Cofres y la Mesa de Crafteo 3×3 (4 Tablones en 2×2).',
    handAction: 'Base de carpintería y combustible rápido de Horno.',
  },
  palos: {
    category: 'Material',
    era: 1,
    desc: 'Varas resistentes que sirven de mango y armazón.',
    purpose: 'Indispensables para forjar hachas, picos, espadas, antorchas y ballestas.',
    handAction: 'Componente estructural para herramientas y antorchas.',
  },
  piedra: {
    category: 'Mineral',
    era: 1,
    desc: 'Roca sólida extraída con Pico de Madera o superior.',
    purpose: 'Construye el Horno de Piedra (anillo de 8 piedras en 3×3), herramientas de piedra y murallas.',
    handAction: 'Bloque básico de albañilería y herramientas Nivel 2.',
  },
  fibra: {
    category: 'Material',
    era: 1,
    desc: 'Hebra vegetal obtenida de arbustos, helechos y juncos.',
    purpose: 'Se trenza para hacer Cuerda, Tela, Cuero reforzado y amarres de estructuras.',
    handAction: 'Material textil y de amarre.',
  },
  cuerda: {
    category: 'Material',
    era: 1,
    desc: 'Soga resistente tejida con fibras vegetales.',
    purpose: 'Necesaria para arcos, ballestas, puentes colgantes, molinos y aparejos.',
    handAction: 'Componente de tensión para armas y maquinaria.',
  },
  cuero: {
    category: 'Material',
    era: 1,
    desc: 'Piel curtida flexible que absorbe golpes ligeros.',
    purpose: 'Permite confeccionar la Armadura de Cuero y correas industriales.',
    handAction: 'Material de protección y talabartería.',
  },
  tela: {
    category: 'Material',
    era: 2,
    desc: 'Tejido fino hilado en taller a partir de fibras.',
    purpose: 'Se usa en aspas de molino, estandartes, tiendas de mercado y forros de armadura.',
    handAction: 'Material textil para edificios y equipo.',
  },
  semilla_trigo: {
    category: 'Cultivo',
    era: 1,
    desc: 'Granos seleccionados listos para sembrar directo en el suelo o tierra arada.',
    purpose: 'Siémbralas desde tu barra rápida para cultivar Trigo Dorado en vivo y alimentar a tu reino.',
    handAction: 'Clic izq./der. (o arrastra) en pasto o tierra arada para sembrar trigo.',
  },
  trigo: {
    category: 'Cultivo',
    era: 1,
    desc: 'Espigas doradas cosechadas en las granjas del reino.',
    purpose: 'Se muele en Harina Fresca o se hornea para producir Pan y alimentar a la colonia.',
    handAction: 'Ingrediente agrícola para cocina y panadería.',
  },
  harina: {
    category: 'Cultivo',
    era: 1,
    desc: 'Polvo fino molido a partir de Trigo Dorado.',
    purpose: 'Ingrediente principal para hornear Pan Michi y Pasteles de Miel.',
    handAction: 'Se hornea o combina en cocina.',
  },
  brote: {
    category: 'Cultivo',
    era: 1,
    desc: 'Pequeño retoño vivo capaz de crecer hasta convertirse en un árbol talable.',
    purpose: 'Plántalo donde quieras para crear bosques de madera renovables alrededor de tu aldea.',
    handAction: 'Clic izq./der. (o arrastra) en pasto para plantar un árbol joven (crece solo o con Abono).',
  },
  hierba_gatera: {
    category: 'Cultivo',
    era: 2,
    desc: 'Planta aromática que entusiasma a cualquier Michi y puede replantarse.',
    purpose: 'Siémbrala para multiplicar cultivos de hierba gatera, subir moral y destilar pociones.',
    handAction: 'Clic izq./der. en tierra o pasto para plantar hierba gatera viva.',
  },
  petalos: {
    category: 'Cultivo',
    era: 1,
    desc: 'Pétalos fragantes de flores silvestres que también brotan al plantarse.',
    purpose: 'Decora tu aldea plantando jardines cosechables o destílalos en Esencia Floral y Abono Michi.',
    handAction: 'Clic izq./der. en pasto para plantar un jardín de flores (Shift + Clic der. recoge).',
  },
  abono_michi: {
    category: 'Cultivo',
    era: 1,
    desc: 'Polvo orgánico fértil estilo polvo de hueso que acelera cualquier planta.',
    purpose: 'Hace crecer árboles jóvenes, trigo, hierba gatera, hongos y parcelas casi al instante.',
    handAction: 'Clic izq./der. sobre un brote, cultivo o parcela para acelerar su crecimiento (+55%).',
  },
  esencia_floral: {
    category: 'Material',
    era: 2,
    desc: 'Extracto concentrado de flora silvestre y hongos luminosos.',
    purpose: 'Base alquímica para destilar Pociones Curativas, Elixires y Tónicos en la Botica.',
    handAction: 'Reactivo alquímico de Era II.',
  },
  gel: {
    category: 'Material',
    era: 1,
    desc: 'Sustancia viscosa y brillante obtenida de limos y cofres.',
    purpose: 'Sirve para invocar Michis míticos en el Santuario y elaborar compuestos explosivos.',
    handAction: 'Recurso mágico-orgánico de botín.',
  },

  // --- Minerales, fundición y alta tecnología ---
  mineral: {
    category: 'Mineral',
    era: 1,
    desc: 'Mena de hierro en bruto extraída con Pico de Piedra o superior.',
    purpose: 'Introdúcelo en el Horno de Piedra con combustible para fundir Lingotes de Hierro.',
    handAction: 'Material en bruto: llévalo al Horno para fundirlo.',
  },
  cobre: {
    category: 'Mineral',
    era: 2,
    desc: 'Mena cobriza brillante extraída de vetas de cobre.',
    purpose: 'Se funde en el Horno para obtener Lingotes de Cobre y aleaciones de Bronce.',
    handAction: 'Llévalo al Horno para fundirlo en Lingote de Cobre.',
  },
  oro: {
    category: 'Mineral',
    era: 2,
    desc: 'Pepita reluciente extraída con Pico de Bronce o Hierro.',
    purpose: 'Se funde en Lingotes de Oro para armaduras reales, comercio y tecnología avanzada.',
    handAction: 'Llévalo al Horno para fundirlo en Lingote de Oro.',
  },
  lingote: {
    category: 'Mineral',
    era: 2,
    desc: 'Barra de hierro forjado y purificado en horno.',
    purpose: 'Desbloquea herramientas de Hierro, Placas de Acero, Engranajes, Ballestas y maquinaria.',
    handAction: 'Metal principal de la Era II y III.',
  },
  lingote_cobre: {
    category: 'Mineral',
    era: 2,
    desc: 'Barra maleable y conductora fundida a partir de cobre.',
    purpose: 'Se alea con hierro para forjar Bronce y se usa en conductos y componentes técnicos.',
    handAction: 'Metal conductor para aleaciones y talleres.',
  },
  lingote_bronce: {
    category: 'Mineral',
    era: 2,
    desc: 'Aleación dura y resistente de cobre con metal refinado.',
    purpose: 'Forja herramientas, espadas y armaduras de Bronce capaces de picar Oro y Cristal.',
    handAction: 'Metal intermedio de alta durabilidad.',
  },
  lingote_oro: {
    category: 'Mineral',
    era: 3,
    desc: 'Barra preciosa de oro puro moldeada en horno.',
    purpose: 'Forja Armadura de Oro, mejoras reales del Castillo y circuitos de precisión.',
    handAction: 'Metal precioso para equipo de élite.',
  },
  placa_acero: {
    category: 'Pieza Mecánica',
    era: 3,
    desc: 'Lámina metálica prensada de altísima resistencia.',
    purpose: 'Blinda Chasis de Tanque, Orugas, Armadura Blindada y fortalezas industriales.',
    handAction: 'Blindaje industrial para maquinaria pesada.',
  },
  cristal: {
    category: 'Mineral',
    era: 3,
    desc: 'Gema energética cristalina que requiere Pico de Bronce o Hierro.',
    purpose: 'Forja herramientas y armaduras de Cristal, Linternas y lentes de alta potencia.',
    handAction: 'Gema energética de Era III–IV.',
  },
  polvo_cristal: {
    category: 'Material',
    era: 3,
    desc: 'Cristal pulverizado cargado de energía luminosa.',
    purpose: 'Catalizador para pociones élite, munición especial y mecanismos energéticos.',
    handAction: 'Polvo reactivo de laboratorio.',
  },
  obsidiana: {
    category: 'Mineral',
    era: 3,
    desc: 'Vidrio volcánico negro de dureza extrema.',
    purpose: 'Forja la letal Espada de Obsidiana y refuerzos casi indestructibles.',
    handAction: 'Mineral volcánico de nivel máximo.',
  },
  nucleo: {
    category: 'Pieza Mecánica',
    era: 3,
    desc: 'Núcleo energético raro obtenido de jefes y cofres sellados.',
    purpose: 'Alimenta maquinaria avanzada, invocaciones legendarias y armamento de élite.',
    handAction: 'Componente energético central.',
  },
  arcilla: {
    category: 'Mineral',
    era: 1,
    desc: 'Barro moldeable recogido junto a rocas y riberas.',
    purpose: 'Se cuece en el Horno para producir Ladrillos Cocidos y alfarería resistente.',
    handAction: 'Llévala al Horno para cocer Ladrillos.',
  },
  ladrillo: {
    category: 'Material',
    era: 2,
    desc: 'Bloque de arcilla horneada ideal para construcción sólida.',
    purpose: 'Construye hornos industriales, panaderías, talleres y muros reforzados.',
    handAction: 'Material de mampostería avanzada.',
  },
  vidrio: {
    category: 'Material',
    era: 2,
    desc: 'Recipiente transparente fundido a altas temperaturas.',
    purpose: 'Necesario para envasar pociones en la Botica, Linternas y equipos de laboratorio.',
    handAction: 'Envase esencial de alquimia e iluminación.',
  },
  combustible: {
    category: 'Mineral',
    era: 2,
    desc: 'Carbón mineral compacto de altísimo poder calorífico.',
    purpose: 'Arde durante 28 segundos en el Horno y sirve como base para Pólvora y Motores a Vapor.',
    handAction: 'Combustible premium para Hornos y Calderas.',
  },
  polvora: {
    category: 'Munición',
    era: 3,
    desc: 'Mezcla explosiva granulada refinada en taller.',
    purpose: 'Alimenta Mosquetes de Chispa, Cañones de Mano y Proyectiles de Tanque.',
    handAction: 'Explosivo industrial y munición de artillería.',
  },

  // --- Estaciones colocables ---
  mesa_crafteo_item: {
    category: 'Estación',
    era: 1,
    desc: 'Banco de carpintero portátil con cuadrícula 3×3.',
    purpose: 'Colócala en el suelo para desbloquear todas las recetas 3×3: picos, espadas, hornos y piezas.',
    handAction: 'Clic izq. o der. en el suelo para colocarla al instante.',
  },
  horno_item: {
    category: 'Estación',
    era: 1,
    desc: 'Horno de mampostería con 3 ranuras (material, combustible y salida).',
    purpose: 'Funde Hierro, Cobre, Oro, Ladrillos y cocina alimentos en tiempo real.',
    handAction: 'Clic izq. o der. en el suelo para colocarlo al instante.',
  },
  cofre_item: {
    category: 'Estación',
    era: 1,
    desc: 'Baúl reforzado de madera con 120 espacios de almacenamiento.',
    purpose: 'Guarda excedentes del reino y conecta suministros para tus Michis trabajadores.',
    handAction: 'Clic izq. o der. en el suelo para colocarlo al instante.',
  },
  yunque_item: {
    category: 'Estación',
    era: 2,
    desc: 'Yunque macizo de hierro y piedra para forja militar y templado.',
    purpose: 'Abre la Forja Real para fabricar armas/armaduras y templar permanentemente el arsenal del reino (+15% Ataque y +2 Defensa por nivel).',
    handAction: 'Clic izq. o der. para colocarlo al instante (Shift + Clic der. para recoger).',
  },
  mesa_ingenieria_item: {
    category: 'Estación',
    era: 2,
    desc: 'Banco técnico con escuadras y planos para bloques modulares y maquinaria.',
    purpose: 'Permite fabricar bloques de castillo/laboratorio en lote, piezas mecánicas, armas de pólvora y módulos de tanque.',
    handAction: 'Clic izq. o der. para colocarla al instante (Shift + Clic der. para recoger).',
  },

  // --- Bloques modulares de construcción ---
  muralla_madera_item: {
    category: 'Bloque',
    era: 1,
    desc: 'Sección modular de empalizada de troncos afilados (220 HP).',
    purpose: 'Se conecta automáticamente con murallas y portones vecinos; arrastra para trazar defensas rápidas.',
    handAction: 'Arrastra con Clic izq. para trazar muros (Shift + Clic der. para recoger).',
  },
  muro_piedra_item: {
    category: 'Bloque',
    era: 2,
    desc: 'Bloque fortificado de piedra labrada para castillos y murallas (520 HP).',
    purpose: 'Se enlaza automáticamente en esquinas, líneas y portones; resiste asedios nocturnos.',
    handAction: 'Arrastra con Clic izq. sobre suelo o baldosas (Shift + Clic der. para recoger).',
  },
  porton_item: {
    category: 'Bloque',
    era: 1,
    desc: 'Puerta blindada de madera y hierro que se integra a tus murallas (340 HP).',
    purpose: 'Se abre automáticamente para ti y tus Michis mientras mantiene fuera a los enemigos.',
    handAction: 'Clic izq. o der. para colocarlo en una brecha de muralla (Shift + Clic der. para recoger).',
  },
  piso_piedra_item: {
    category: 'Bloque',
    era: 1,
    desc: 'Losa nivelada de piedra medieval para patios, plazas y castillos.',
    purpose: 'Otorga +22% de velocidad al caminar y permite colocar murallas, mesas y antorchas encima.',
    handAction: 'Arrastra con Clic izq. para pavimentar suelos (Shift + Clic der. para recoger).',
  },
  piso_lab_item: {
    category: 'Bloque',
    era: 3,
    desc: 'Baldosa técnica de acero y vidrio templado para laboratorios y fábricas.',
    purpose: 'Otorga +30% de velocidad de paso y sirve de piso base para mesas de ingeniería y maquinaria.',
    handAction: 'Arrastra con Clic izq. para construir suelos de laboratorio (Shift + Clic der. para recoger).',
  },

  // --- Iluminación ---
  antorcha: {
    category: 'Iluminación',
    era: 1,
    desc: 'Palo encendido con resina ardiente que ahuyenta la penumbra.',
    purpose: 'Ilumina en tu mano por la noche y puede plantarse en el suelo o sobre pisos para alumbrar castillos y granjas.',
    handAction: 'Sosténla para iluminar, o haz Clic izq./der. para plantarla en el suelo (Shift + Clic der. para recoger).',
  },
  linterna: {
    category: 'Iluminación',
    era: 3,
    desc: 'Farol sellado con cristal luminoso de largo alcance colocable en el mundo.',
    purpose: 'Proyecta una luz azul cristalina amplia en mano o plantada sobre pasto y baldosas.',
    handAction: 'Sosténla para iluminar, o haz Clic izq./der. para colocarla en el suelo (Shift + Clic der. recoge).',
  },

  // --- Herramientas ---
  hacha_madera: {
    category: 'Herramienta',
    era: 1,
    desc: 'Hacha ligera tallada en tablones y palos.',
    purpose: 'Acelera la tala de árboles y permite equipar a tus Michis Leñadores.',
    handAction: 'Clic izq. (o mantén pulsado) para talar árboles más rápido.',
  },
  pico_madera: {
    category: 'Herramienta',
    era: 1,
    desc: 'Tu primer pico artesanal para romper roca superficial.',
    purpose: 'Desbloquea la extracción de Piedra y Arcilla (Nivel 1) para avanzar a herramientas de piedra.',
    handAction: 'Clic izq. (o mantén) sobre rocas para extraer Piedra.',
  },
  azada_madera: {
    category: 'Herramienta',
    era: 1,
    desc: 'Azada sencilla para arar tierra fértil estilo Minecraft.',
    purpose: 'Ara el pasto en Tierra Arada para sembrar trigo y hierba gatera más rápido.',
    handAction: 'Clic derecho en el pasto para arar Tierra Fértil; Clic izq. cosecha cultivos maduros.',
  },
  hacha_piedra: {
    category: 'Herramienta',
    era: 1,
    desc: 'Hacha con hoja de roca tallada mucho más contundente.',
    purpose: 'Tala pinos, robles y árboles grandes en pocos golpes.',
    handAction: 'Clic izq. (o mantén) para talar bosques rápidamente.',
  },
  pico_piedra: {
    category: 'Herramienta',
    era: 1,
    desc: 'Pico robusto de piedra tallada indispensable para minería real.',
    purpose: 'Desbloquea la minería de vetas de Hierro y Cobre (Nivel 2).',
    handAction: 'Clic izq. (o mantén) sobre vetas de Hierro y Cobre.',
  },
  azada_piedra: {
    category: 'Herramienta',
    era: 1,
    desc: 'Azada de piedra equilibrada para arar granjas extensivas.',
    purpose: 'Prepara Tierra Arada para cultivos y potencia el rendimiento de tus Michis Granjeros.',
    handAction: 'Clic derecho en pasto para arar Tierra Fértil; Clic izq. cosecha cultivos maduros.',
  },
  pala_piedra: {
    category: 'Herramienta',
    era: 1,
    desc: 'Pala resistente para excavar tierra, arena y arcilla.',
    purpose: 'Facilita despejar terreno, extraer arcilla y preparar zonas de construcción.',
    handAction: 'Clic izq. para excavar y despejar recursos blandos.',
  },
  hacha_bronce: {
    category: 'Herramienta',
    era: 2,
    desc: 'Hacha forjada en aleación de bronce de filo duradero.',
    purpose: 'Derriba árboles colosales con rapidez y mejora el rendimiento maderero.',
    handAction: 'Clic izq. (o mantén) para tala pesada.',
  },
  pico_bronce: {
    category: 'Herramienta',
    era: 2,
    desc: 'Pico metálico de bronce templado para minería profunda.',
    purpose: 'Desbloquea la extracción de Oro, Cristal y Obsidiana (Nivel 3).',
    handAction: 'Clic izq. (o mantén) sobre vetas de Oro, Cristal y Obsidiana.',
  },
  hacha_lingote: {
    category: 'Herramienta',
    era: 2,
    desc: 'Hacha pesada de hierro forjado en el reino.',
    purpose: 'Corta cualquier árbol en segundos y maximiza la producción de tus Leñadores.',
    handAction: 'Clic izq. (o mantén) para tala industrial.',
  },
  pico_lingote: {
    category: 'Herramienta',
    era: 2,
    desc: 'Pico de hierro forjado de alta penetración.',
    purpose: 'Pica vetas de Hierro, Oro, Cristal y Obsidiana (Nivel 3) a gran velocidad.',
    handAction: 'Clic izq. (o mantén) sobre cualquier veta mineral.',
  },
  azada_lingote: {
    category: 'Herramienta',
    era: 2,
    desc: 'Azada de hierro de precisión para granjas extensivas.',
    purpose: 'Ara Tierra Fértil al instante y maximiza el bono agrícola del reino.',
    handAction: 'Clic derecho en pasto para arar Tierra Fértil; Clic izq. cosecha cultivos maduros.',
  },
  hacha_cristal: {
    category: 'Herramienta',
    era: 4,
    desc: 'Hacha resonante tallada en cristal puro energético.',
    purpose: 'Tala árboles gigantes casi al instante con el máximo poder del reino.',
    handAction: 'Clic izq. (o mantén) para tala suprema.',
  },
  pico_cristal: {
    category: 'Herramienta',
    era: 4,
    desc: 'Pico cristalino capaz de fracturar las vetas más duras.',
    purpose: 'Rompe Obsidiana, Cristal y cualquier mineral al instante (Nivel máximo).',
    handAction: 'Clic izq. (o mantén) para minería ultrarrápida.',
  },
  martillo_constructor: {
    category: 'Herramienta',
    era: 2,
    desc: 'Mazo de obra pensado para levantar planos y reforzar estructuras.',
    purpose: 'Acelera la construcción de planos y repara edificios (+24 HP) o tanques (+22 HP) al golpear.',
    handAction: 'Clic izq. sobre planos o estructuras dañadas para construir/reparar.',
  },
  llave_inglesa: {
    category: 'Herramienta',
    era: 3,
    desc: 'Herramienta de ingeniería mecánica pesada en acero.',
    purpose: 'Repara estructuras (+45 HP) y Tanques Michi (+48 HP) en pleno combate.',
    handAction: 'Clic izq. sobre tanques o edificios dañados para repararlos rápido.',
  },

  // --- Armas ---
  espada_madera: {
    category: 'Arma',
    era: 1,
    desc: 'Hoja de entrenamiento tallada en madera dura.',
    purpose: 'Defensa inicial para repeler limos y escarabajos en tus primeras noches.',
    handAction: 'Clic izq. (o mantén) para atacar enemigos cuerpo a cuerpo.',
  },
  espada_piedra: {
    category: 'Arma',
    era: 1,
    desc: 'Espada pesada con filo de roca tallada.',
    purpose: 'Buen daño temprano contra oleadas nocturnas y guardianes de campamentos.',
    handAction: 'Clic izq. para golpear enemigos con mayor empuje.',
  },
  espada_bronce: {
    category: 'Arma',
    era: 2,
    desc: 'Hoja equilibrada de bronce forjado.',
    purpose: 'Arma confiable de Era II para liderar incursiones contra ruinas.',
    handAction: 'Clic izq. para combatir cuerpo a cuerpo.',
  },
  espada_lingote: {
    category: 'Arma',
    era: 2,
    desc: 'Espada templada de hierro forjado del reino.',
    purpose: 'Arma versátil y letal que además potencia a toda la Guardia Michi.',
    handAction: 'Clic izq. para tajos rápidos de alto daño.',
  },
  espada_cristal: {
    category: 'Arma',
    era: 3,
    desc: 'Hoja translúcida cargada con energía cristalina.',
    purpose: 'Corta armaduras de jefes y oleadas avanzadas con daño devastador.',
    handAction: 'Clic izq. para ataques cristalinos de alto poder.',
  },
  espada_obsidiana: {
    category: 'Arma',
    era: 4,
    desc: 'Hoja volcánica afiladísima forjada en obsidiana pura.',
    purpose: 'El arma cuerpo a cuerpo más temible para derrotar jefes legendarios.',
    handAction: 'Clic izq. para infligir daño masivo cuerpo a cuerpo.',
  },
  ballesta: {
    category: 'Arma',
    era: 2,
    desc: 'Ballesta mecánica de madera, cuerda y hierro.',
    purpose: 'Permite atacar enemigos a distancia sin exponerte al daño cuerpo a cuerpo.',
    handAction: 'Clic izq. hacia el cursor para disparar virotes veloces.',
  },
  mosquete_chispa: {
    category: 'Arma',
    era: 3,
    desc: 'Fusil de pólvora y chispa de largo alcance.',
    purpose: 'Dispara proyectiles explosivos de gran potencia contra grupos y jefes.',
    handAction: 'Clic izq. hacia el cursor para disparar proyectiles explosivos.',
  },
  canon_mano: {
    category: 'Arma',
    era: 4,
    desc: 'Artillería portátil de acero y pólvora de calibre pesado.',
    purpose: 'Desata cañonazos explosivos capaces de barrer oleadas enteras.',
    handAction: 'Clic izq. hacia el cursor para disparar cañonazos explosivos.',
  },

  // --- Armaduras ---
  armadura_cuero: {
    category: 'Armadura',
    era: 1,
    desc: 'Peto ligero cosido con cuero reforzado.',
    purpose: 'Otorga defensa inicial y vida máxima extra al Rey y a toda la colonia.',
    handAction: 'Al fabricarla protege automáticamente al Rey y tus Michis.',
  },
  casco_banana: {
    category: 'Armadura',
    era: 1,
    desc: 'Casco táctico amarillo diseñado especialmente para Michis Banana.',
    purpose: 'Refuerza permanentemente con +35 HP y defensa extra a todo tu Ejército Banana.',
    handAction: 'Mejora de ejército: potencia automáticamente a los Michis Banana.',
  },
  armadura_bronce: {
    category: 'Armadura',
    era: 2,
    desc: 'Coraza de placas de bronce martillado.',
    purpose: 'Brinda protección sólida contra oleadas nocturnas y guardianes de biomas.',
    handAction: 'Protección pasiva de Nivel Bronce para el Rey y la guardia.',
  },
  armadura_hierro: {
    category: 'Armadura',
    era: 2,
    desc: 'Cota metálica de hierro forjado de grado militar.',
    purpose: 'Eleva notablemente la resistencia del Rey y de toda la colonia.',
    handAction: 'Protección pasiva de Nivel Hierro.',
  },
  armadura_oro: {
    category: 'Armadura',
    era: 3,
    desc: 'Armadura ceremonial de oro puro digna de la corona.',
    purpose: 'Aporta alta defensa y gran incremento de salud máxima al reino.',
    handAction: 'Protección pasiva de Nivel Oro.',
  },
  armadura_cristal: {
    category: 'Armadura',
    era: 3,
    desc: 'Armadura facetada que absorbe impactos mediante energía cristalina.',
    purpose: 'Protección de élite para incursiones contra jefes y biomas peligrosos.',
    handAction: 'Protección pasiva de Nivel Cristal.',
  },
  armadura_blindada: {
    category: 'Armadura',
    era: 4,
    desc: 'Exocoraza pesada de placas de acero industrial.',
    purpose: 'Máxima defensa del juego (+15 Defensa y +45 HP) para la guerra blindada.',
    handAction: 'Protección pasiva de Nivel Máximo.',
  },

  // --- Comida y Pociones ---
  pan: {
    category: 'Comida',
    era: 1,
    desc: 'Hogaza tibia recién salida del horno del reino.',
    purpose: 'Alimento básico de supervivencia: cura +28 HP y sube +8 de moral al instante.',
    handAction: 'Clic derecho (o clic en ranura activa) para comer.',
  },
  bayas: {
    category: 'Comida',
    era: 1,
    desc: 'Frutos rojos silvestres recolectados en arbustos.',
    purpose: 'Bocadillo rápido (+12 HP) e ingrediente para preparar Jugo de Bayas.',
    handAction: 'Clic derecho para comer rápidamente.',
  },
  hongo: {
    category: 'Comida',
    era: 1,
    desc: 'Seta fresca comestible que también puede replantarse en el suelo.',
    purpose: 'Plántala para armar una granja de hongos, cómela (+10 HP) o cocínala en Sopa de Hongos.',
    handAction: 'Clic izq./der. en el suelo para plantar hongos (Esc + Clic der. para comer).',
  },
  miel: {
    category: 'Comida',
    era: 2,
    desc: 'Néctar dorado cosechado de colmenas y flores tropicales.',
    purpose: 'Restaura salud/moral (+14 HP) y sirve para hornear el Pastel de Miel.',
    handAction: 'Clic derecho para consumir o úsala en repostería.',
  },
  leche: {
    category: 'Comida',
    era: 2,
    desc: 'Jarra de leche fresca de los establos del reino.',
    purpose: 'Ingrediente clave para elaborar Queso Artesanal y banquetes.',
    handAction: 'Ingrediente culinario de granja.',
  },
  pescado: {
    category: 'Comida',
    era: 1,
    desc: 'Captura fresca de los ríos y lagunas cercanas.',
    purpose: 'El favorito de los Michis: recupera +16 HP y sube la moral.',
    handAction: 'Clic derecho para comer.',
  },
  queso: {
    category: 'Comida',
    era: 2,
    desc: 'Rueda curada de queso cremoso de lechería.',
    purpose: 'Provisión duradera para expediciones (+20 HP y +6 Moral).',
    handAction: 'Clic derecho para comer.',
  },
  jugo_bayas: {
    category: 'Comida',
    era: 2,
    desc: 'Bebida refrescante prensada con bayas maduras.',
    purpose: 'Recupera +18 HP y levanta rápidamente la moral del Rey (+8).',
    handAction: 'Clic derecho para beber.',
  },
  sopa_hongos: {
    category: 'Comida',
    era: 2,
    desc: 'Caldo humeante de hongos silvestres y hierbas.',
    purpose: 'Comida abundante de combate que recupera +36 HP y +12 Moral.',
    handAction: 'Clic derecho para comer.',
  },
  pastel_miel: {
    category: 'Comida',
    era: 3,
    desc: 'Pastel festivo glaseado con miel dorada.',
    purpose: 'Banquete portátil: cura +48 HP y dispara la moral (+18).',
    handAction: 'Clic derecho para comer.',
  },
  pocion_vida: {
    category: 'Poción',
    era: 2,
    desc: 'Frasco destilado en la Botica con esencia curativa.',
    purpose: 'Cura de emergencia en combate: restaura +65 HP de golpe.',
    handAction: 'Clic derecho para beber al instante.',
  },
  elixir_velocidad: {
    category: 'Poción',
    era: 3,
    desc: 'Poción celeste efervescente cargada de reflejos felinos.',
    purpose: 'Otorga +28% de velocidad de movimiento durante 45 segundos.',
    handAction: 'Clic derecho para beber y activar turbo de velocidad.',
  },
  tonico_fuerza: {
    category: 'Poción',
    era: 3,
    desc: 'Brebaje ámbar ardiente destilado para la batalla.',
    purpose: 'Aumenta tu fuerza de ataque un +35% durante 45 segundos.',
    handAction: 'Clic derecho para beber y potenciar tus golpes.',
  },

  // --- Maquinaria pesada e industria ---
  engranaje: {
    category: 'Pieza Mecánica',
    era: 3,
    desc: 'Rueda dentada de hierro calibrada para transmitir potencia.',
    purpose: 'Corazón de la Era Industrial: construye Motores a Vapor, Taladros y Talleres.',
    handAction: 'Componente mecánico para maquinaria avanzada.',
  },
  motor_vapor: {
    category: 'Pieza Mecánica',
    era: 3,
    desc: 'Propulsor presurizado de caldera y pistones en acero.',
    purpose: 'Da potencia a Tanques Michi y maquinaria pesada de fábrica.',
    handAction: 'Pieza clave en el Hangar de Tanques.',
  },
  orugas: {
    category: 'Pieza Mecánica',
    era: 3,
    desc: 'Cadenas articuladas de tracción todo terreno.',
    purpose: 'Permiten ensamblar Tanques Michi capaces de cruzar cualquier bioma.',
    handAction: 'Pieza clave en el Hangar de Tanques.',
  },
  chasis_tanque: {
    category: 'Pieza Mecánica',
    era: 4,
    desc: 'Casco acorazado soldado con Placas de Acero.',
    purpose: 'Estructura principal blindada para ensamblar vehículos de guerra Michi.',
    handAction: 'Pieza clave en el Hangar de Tanques.',
  },
  torreta_canon: {
    category: 'Pieza Mecánica',
    era: 4,
    desc: 'Torreta giratoria equipada con cañón de gran calibre.',
    purpose: 'Armamento principal al ensamblar un Tanque en la Fábrica de Tanques.',
    handAction: 'Pieza clave en el Hangar de Tanques.',
  },
  municion_tanque: {
    category: 'Munición',
    era: 4,
    desc: 'Proyectil perforante explosivo de artillería blindada.',
    purpose: 'Munición pesada para los cañones de los Tanques Michi.',
    handAction: 'Se carga automáticamente al disparar desde un Tanque.',
  },
  cinta_item: {
    category: 'Pieza Mecánica',
    era: 2,
    desc: 'Cinta transportadora motorizada con flecha direccional orientable.',
    purpose: 'Empuja mobs y botines hacia Trituradoras, Tolvas o Cofres para armar granjas técnicas.',
    handAction: 'Pulsa R para girar dirección y clic en el suelo para colocar (Shift+clic der. recoge).',
  },
  tolva_item: {
    category: 'Pieza Mecánica',
    era: 2,
    desc: 'Embudo mecánico de succión automática para logística industrial.',
    purpose: 'Aspira drops del suelo y vacía máquinas cercanas directo a tus Cofres y almacén.',
    handAction: 'Colócala cerca de Trituradoras, Cosechadoras o Taladros para recoger todo automáticamente.',
  },
  cebo_mobs_item: {
    category: 'Estación',
    era: 2,
    desc: 'Baliza rúnica técnica que invoca oleadas controladas de enemigos salvajes.',
    purpose: 'Núcleo de tus granjas automáticas de mobs: combínalo con Cintas, Trituradora y Tolva.',
    handAction: 'Colócalo en tu cámara de granja y usa [E] sobre él para encenderlo o pausarlo.',
  },
  trituradora_item: {
    category: 'Pieza Mecánica',
    era: 2,
    desc: 'Plataforma industrial con aspas giratorias de acero templado.',
    purpose: 'Elimina automáticamente a los mobs empujados sobre ella y deja caer su botín para la Tolva.',
    handAction: 'Colócala al final de una línea de Cintas Transportadoras junto a una Tolva.',
  },
  taladro_item: {
    category: 'Estación',
    era: 2,
    desc: 'Perforadora mecánica que extrae piedra, mineral y cristal del subsuelo sin descanso.',
    purpose: 'Alimenta Hornos, Tolvas y Cofres adyacentes de forma totalmente autónoma.',
    handAction: 'Colócalo en el suelo (ideal cerca de vetas o rocas) y conecta una Tolva o Cofre al lado.',
  },
  cosechadora_item: {
    category: 'Estación',
    era: 2,
    desc: 'Segadora rotatoria que vigila un área de 5×5 casillas de cultivo.',
    purpose: 'Cosecha cultivos maduros, resiembra la casilla al instante y deposita el excedente.',
    handAction: 'Colócala en el centro de tu Granja (Z) para lograr agricultura 100% automática.',
  },
  catapulta_item: {
    category: 'Arma',
    era: 2,
    desc: 'Máquina de asedio pesada que lanza peñascos explosivos en arco parabólico.',
    purpose: 'Bombardea grupos de enemigos a gran distancia (340px) con daño explosivo en área.',
    handAction: 'Colócala detrás de tus murallas o torres para defender el reino contra oleadas.',
  },
};

const USED_IN_MAP: Record<string, string[]> = (() => {
  const map: Record<string, string[]> = {};
  for (const r of RECIPES) {
    const outName = getItemDef(r.out)?.name ?? r.out;
    for (const [ingId, qty] of Object.entries(r.cost)) {
      if (qty <= 0) continue;
      if (!map[ingId]) map[ingId] = [];
      if (!map[ingId].includes(outName)) {
        map[ingId].push(outName);
      }
    }
  }
  return map;
})();

export function getItemCatalogInfo(itemId: string): ResolvedItemInfo {
  const def = getItemDef(itemId);
  const meta = CATALOG_DATA[itemId];

  const fallbackCategory: ItemCategoryLabel = isModularBlockItem(itemId)
    ? 'Bloque'
    : isPlaceableWorkstationItem(itemId)
      ? 'Estación'
      : def?.type === 'tool'
        ? 'Herramienta'
        : def?.type === 'weapon'
          ? 'Arma'
          : def?.type === 'armor'
            ? 'Armadura'
            : def?.type === 'light'
              ? 'Iluminación'
              : EDIBLE_ITEM_STATS[itemId]
                ? 'Comida'
                : 'Material';

  const resolvedMeta: ItemCatalogMeta = meta ?? {
    category: fallbackCategory,
    era: 1,
    desc: `${def?.name ?? itemId} obtenido en tu aventura por el reino.`,
    purpose: 'Sirve para craftear recetas, construir estructuras o equipar al reino.',
    handAction: 'Sosténlo en tu barra rápida para usarlo.',
  };

  const stats: string[] = [];
  if (def?.power) {
    stats.push(def.type === 'weapon' ? `Ataque ${def.power}` : `Poder ${def.power}`);
  }
  if (def?.defense) {
    stats.push(`Defensa +${def.defense}`);
  }
  const edible = EDIBLE_ITEM_STATS[itemId];
  if (edible) {
    stats.push(`+${edible.hp} HP · +${edible.morale} Moral${edible.extra ? ` · ${edible.extra}` : ''}`);
  }
  const smelt = FURNACE_SMELT_RECIPES[itemId];
  const smeltsInto = smelt ? getItemDef(smelt.outputId)?.name ?? smelt.outputId : undefined;
  if (smeltsInto) {
    stats.push(`Horno → ${smeltsInto}`);
  }
  const fuelSeconds = FURNACE_FUEL_SECONDS[itemId];
  if (fuelSeconds) {
    stats.push(`Combustible ${fuelSeconds}s`);
  }

  return {
    id: itemId,
    name: def?.name ?? itemId,
    ...resolvedMeta,
    stats,
    usedIn: USED_IN_MAP[itemId] ?? [],
    smeltsInto,
    fuelSeconds,
    edible,
  };
}

export function getAllCatalogItemIds(): string[] {
  return Object.keys(ITEMS);
}

export function hasExplicitCatalogEntry(itemId: string): boolean {
  return Object.prototype.hasOwnProperty.call(CATALOG_DATA, itemId);
}
