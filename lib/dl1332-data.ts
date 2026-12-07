export type ScaleEntry = [number, number];

export const mk = (limits: number[], rates: number[]): ScaleEntry[] =>
  limits.map((x, i) => [x, rates[i]]);

export const sc = (value: number, table: ScaleEntry[]): number => {
  let acc = 0;
  let prev = 0;
  for (const [limit, rate] of table) {
    if (value > prev) {
      acc += ((Math.min(value, limit) - prev) * rate) / 100;
    }
    prev = limit;
  }
  return acc;
};

export const formatARS = (v: number): string =>
  '$ ' +
  (v || 0).toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const parseARS = (raw: string): number => {
  if (!raw) return 0;
  const cleaned = raw.replace(/\./g, '').replace(',', '.');
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const formatMoneyInput = (raw: string): string => {
  const cleaned = raw.replace(/[^\d,]/g, '');
  const parts = cleaned.split(',');
  let intPart = parts[0].replace(/^0+(?=\d)/, '');
  intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (parts.length > 1) {
    return intPart + ',' + parts[1].slice(0, 2);
  }
  return intPart;
};

const INF = Infinity;
export const GAB = 174964;
export const TER1 = 188683;
export const TER2 = 160911;
export const TER3 = 129459;
export const VIAJE = 78692;

export const L1 = [127185554, 1271855316, INF];
export const L2 = [63592770, 317963878, 635927658, 1271855316, INF];
export const LT = [
  6385519,
  12718535,
  63592770,
  127185554,
  635927658,
  1271855316,
  INF,
];

export const A1 = mk(L1, [9, 7, 5]);
export const A2 = mk(L1, [15, 10, 5]);

export const LB5 = [6385519, 12718535, 63592770, 127185554, 635927658, INF];

export const R63 = [
  {
    n: '63 a) Medición y planos',
    m: 166910,
    t: mk(
      [2226995383, 2783744236, 3340493088, 3897241927, 4453990780, INF],
      [1, 0.8, 0.65, 0.5, 0.4, 0.3]
    ),
  },
  {
    n: '63 b) Medición de superficie',
    m: 31868,
    t: mk(LB5, [0.25, 0.2, 0.15, 0.1, 0.075, 0.05]),
  },
  {
    n: '63 c) Cómputo sin medición',
    m: 95369,
    t: mk(LB5, [0.75, 0.6, 0.5, 0.4, 0.3, 0.2]),
  },
  {
    n: '63 d) Cómputo con medición',
    m: 222523,
    t: mk(LB5, [1.75, 1.5, 1.25, 1, 0.75, 0.5]),
  },
];

export const L56 = mk([56682388, 566824090, 1133648249, INF], [1.5, 1, 0.8, 0.6]);

export const TAS: [string, number, number[]][] = [
  ['Urbana/suburbana · estimativa', 25384, [0.4, 0.3, 0.25, 0.2, 0.15, 0.1, 0.05]],
  ['Urbana/suburbana · ordinaria', 127154, [2, 1.75, 1.5, 1.25, 1, 0.75, 0.5]],
  ['Rural · estimativa', 31868, [0.5, 0.4, 0.3, 0.25, 0.2, 0.15, 0.1]],
  ['Rural · ordinaria', 143095, [2.25, 2, 1.75, 1.5, 1.25, 1, 0.75]],
  ['Obra de ingeniería · estimativa', 38117, [0.6, 0.5, 0.4, 0.3, 0.25, 0.2, 0.15]],
  ['Obra de ingeniería · ordinaria', 190724, [3, 2.75, 2.5, 2.25, 2, 1.75, 1.25]],
  [
    'Instalación eléctrica/industrial · estimativa',
    44435,
    [0.7, 0.6, 0.5, 0.4, 0.3, 0.25, 0.2],
  ],
  [
    'Instalación eléctrica/industrial · ordinaria',
    381546,
    [6, 5, 4.25, 3.5, 2.75, 2.25, 1.5],
  ],
  ['Daños (siniestro)', 476901, [7.5, 6, 4.5, 3.5, 3, 2.75, 2.5]],
];

export const E112 = mk(
  [6385519, 12718535, 63592770, 127185554, INF],
  [8, 7, 6, 5, 4]
);
export const E109 = mk(
  [1113491, 1670250, 2783744208, 3340493116, 3897241941, 44540151943, INF],
  [2, 1.75, 1.5, 1.25, 1, 0.75, 0.5]
);
export const E116 = mk([127185554, 635927658, 1271855316, INF], [3, 2, 1, 0.5]);
export const E18 = mk([127185554, 635927658, 1271855316, INF], [1.5, 1, 0.75, 0.5]);

export const IC = [
  [8, 7, 6, 5, 4],
  [10, 8, 7, 6, 5],
  [12, 10, 9, 8, 7],
];
export const IK = [
  [12, 10, 8, 6, 4],
  [14, 12, 10, 7, 6],
  [16, 14, 12, 10, 8],
];
export const II = [
  [3, 1.5, 0.75, 0.375, 0.1575],
  [4, 2, 1.5, 0.5, 0.25],
  [5, 2.5, 1.25, 0.625, 0.3125],
];

export const DEFAULT_DEST: [string, number][] = (
  'Vivienda unifamiliar ≤100 m²:.8;Vivienda ≤150 m²:1;Vivienda ≤200 m²:1.1;Vivienda 200–300 m²:1.2;Vivienda >300 m²:1.35;Vivienda >300 m² c/ instalaciones especiales:1.5;Vivienda prefabricada (presupuesto):0;Dptos. planta baja:.85;Dptos. hasta 2 plantas:1.1;Dptos. 2 a 4 plantas:1.25;Dptos. más de 4 plantas:1.4;Oficinas/comercios PB:.9;Oficinas/comercios hasta 4 plantas:1.1;Oficinas/comercios más de 4 plantas:1.2;Galería comercial 1 nivel:1.1;Galería comercial 2 niveles:1.2;Galería comercial más de 2 plantas:1.3;Cochera HºAº 1 nivel:.5;Cochera más de 1 planta:.65;Cochera techo de chapa/fibrocemento:.35;Tinglado chapa s/estruc. simple:.15;Tinglado estruc. reticulada:.25;Tinglado HºAº:.35;Galpón PB chapa s/estruc. simple:.25;Galpón PB estruc. reticulada:.35;Galpón PB HºAº:.5;Galpón uso familiar:.4;Banco (local adaptado):1.85;Banco (proyectado ex profeso):2;Cines, auditorios:2.5;Casinos, salas de juego:2.3;Albergues estudiantiles:1.2;Moteles:1.2;Teatros:2.6;Restaurant, bares, locales bailables:1.5;Jardín de infantes/guardería:1.1;Escuela primaria rural:1;Escuela primaria urbana:1.5;Escuela primaria especial:1.8;Escuela secundaria común:1.8;Escuela secundaria especial:2.1;Edificio industrial (presupuesto):0;Dispensario/consultorio externo:1.3;Clínica hasta 200 m²:2;Clínica más de 200 m²:2.2;Sanatorio:2.85;Hospital:2.85;Sala de velatorio:1.2;Edificio institucional:1.8'
)
  .split(';')
  .map((s) => {
    const k = s.lastIndexOf(':');
    return [s.slice(0, k), +s.slice(k + 1)];
  });

export const CAT: Record<'m' | 'p', [string, number][]> = {
  m: [
    ['Art. 51 b) Replanteo manzana rectangular ≤1 ha', 256933],
    ['Art. 51 b) Replanteo manzana rectangular 1–5 ha', 413247],
    ['Art. 51 b) Replanteo manzana irregular ≤1 ha', 511407],
    ['Art. 51 b) Replanteo manzana irregular 1–5 ha', 820496],
    ['Art. 51 c) Replanteo lote, manzana rectangular (c/u)', 30230],
    ['Art. 51 c) Replanteo lote, manzana irregular (c/u)', 60043],
    ['Art. 52 a) Líneas de calle (por km)', 78692],
    ['Art. 53 d) Amojonamiento lote rectangular (c/u)', 16594],
    ['Art. 53 e) Amojonamiento lote irregular (c/u)', 52489],
    ['Art. 54 Pertenencia minera 6 ha', 542290],
    ['Art. 54 Dos pertenencias 6 ha', 962189],
    ['Art. 54 Tres pertenencias 6 ha', 1592044],
    ['Art. 54 Pertenencia 12 ha', 839728],
    ['Art. 54 Dos pertenencias 12 ha', 1347109],
    ['Art. 54 Tres pertenencias 12 ha', 1880692],
    ['Art. 55 a) Azimut de una línea', 2226245],
    ['Art. 55 b) Latitud de un punto', 2345276],
    ['Art. 55 c) Latitud y azimut en un punto', 3182449],
    ['Art. 58 Diligenciamiento de planos', 437395],
  ],
  p: [
    ['Art. 107 Concurrencia a audiencia judicial', 52489],
    ['Art. 108 Consulta sin inspección ocular', 52489],
    ['Art. 108 Consulta con inspección fuera del domicilio', 78692],
    ['Art. 58 Diligenciamiento ante reparticiones', 437395],
  ],
};

export const LBL: Record<string, string> = {
  arq: 'Proyecto y dirección (Arts. 78–86)',
  rel: 'Relevamientos y cómputos (Art. 63)',
  r109: 'Relevamientos · Estudio técnico Art. 109 (obligatorio)',
  urb: 'Mensura urbana',
  rur: 'Mensura rural',
  top: 'Topografía',
  itm: 'Ítems unitarios Cap. III',
  tas: 'Tasaciones y daños',
  per: 'Peritaje y estudios',
  rep: 'Representación técnica',
  itp: 'Consultas, audiencias y gestiones',
  ing: 'Obras de ingeniería',
  a281: 'Art. 28 · Arquitectura',
  a282: 'Art. 28 · Mensuras',
  a283: 'Art. 28 · Tasaciones',
  a284: 'Art. 28 · Pericias y rep.',
  a285: 'Art. 28 · Ingeniería',
};

export const TAB_NAMES = [
  'Datos',
  'Arquitectura',
  'Mensuras',
  'Tasaciones',
  'Pericias y rep.',
  'Ingeniería',
  'Resumen',
] as const;

export const TAB_KEYS: Record<number, string[]> = {
  0: [],
  1: ['arq', 'rel', 'r109', 'a281'],
  2: ['urb', 'rur', 'top', 'itm', 'a282'],
  3: ['tas', 'a283'],
  4: ['per', 'rep', 'itp', 'a284'],
  5: ['ing', 'a285'],
  6: Object.keys(LBL),
};

export const DEFAULT_HON: [string, [string, number, number][]][] = [
  [
    'Hora de trabajo',
    [
      ['En gabinete', 0.04, 39000],
      ['En terreno', 0.05, 49000],
      ['Traslado al terreno', 0.03, 30000],
    ],
  ],
  [
    'Mensura urbana',
    [
      ['Hasta 500 m²', 2.1, 2042000],
      ['Hasta 1.000 m²', 3, 2916000],
      ['Hasta 2.500 m²', 3.4, 3305000],
      ['Hasta 5.000 m²', 4.1, 3986000],
      ['Hasta 10.000 m²', 4.4, 4277000],
    ],
  ],
  [
    'Subdivisión urbana',
    [
      ['Hasta 2 lotes', 1, 972000],
      ['Hasta 5 lotes', 2, 1944000],
      ['Hasta 10 lotes', 4.8, 4666000],
      ['Hasta 25 lotes', 8.9, 8651000],
    ],
  ],
  [
    'Subdivisión urbana en PH',
    [
      ['Hasta 2 UF', 1.4, 1361000],
      ['Hasta 5 UF', 3.5, 3402000],
      ['Hasta 10 UF', 4.9, 4763000],
      ['Hasta 20 UF', 10.5, 10206000],
    ],
  ],
  [
    'Mensura rural',
    [
      ['Hasta 5 ha', 4.1, 3986000],
      ['Hasta 10 ha', 5.1, 4958000],
      ['Hasta 50 ha', 5.6, 5444000],
      ['Hasta 100 ha', 6.7, 6513000],
      ['Hasta 150 ha', 8.3, 8068000],
      ['Hasta 250 ha', 11.1, 10789000],
      ['Hasta 500 ha', 15.9, 15455000],
      ['Hasta 1000 ha', 20.8, 20218000],
    ],
  ],
  [
    'Subdivisión rural',
    [
      ['Hasta 5 lotes', 3.6, 3500000],
      ['Hasta 10 lotes', 8.3, 8068000],
      ['Hasta 25 lotes', 12.1, 11761000],
    ],
  ],
  [
    'Línea de ribera / canales',
    [
      ['Por km sin cálculo', 1.4, 1361000],
      ['Por km con cálculo', 4.2, 4083000],
    ],
  ],
  [
    'Estudio ambiental',
    [
      ['Amerita / No amerita', 1.3, 1264000],
      ['Aviso de proyecto', 4.4, 4277000],
      ['E.I.A.', 13.1, 12733000],
    ],
  ],
];

export const PORTAL_LINKS: [string, string][] = [
  ['Google Earth Web', 'https://earth.google.com/web/'],
  ['Colegio de Ingenieros Civiles de Córdoba', 'https://www.civiles.org.ar/'],
  ['Mapas Córdoba (IDECOR)', 'https://mapascordoba.gob.ar/#/mapas'],
  ['Caja de Previsión Ley 8470', 'https://www.caja8470.com.ar/'],
  ['Ciudadano Digital (CiDi)', 'https://cidi.cba.gov.ar/portal-publico/'],
];

export const MODULE_EXTERNAL_LINKS: [string, string][] = [
  [
    'Cálculo de materiales de obra (ver ayuda dentro de la sub aplicación)',
    'https://jzambrano2010.github.io/presupuestador-y-c-mputo-de-obras-profesional/',
  ],
  [
    'Presupuestador Completo (ver ayuda dentro de la sub aplicación)',
    'https://jzambrano2010.github.io/presupuestador-completo/',
  ],
  [
    'Análisis Catastro, Informe Técnico, Descripción de la Parcela, etc. (ver ayuda dentro de la sub aplicación)',
    'https://jzambrano2010.github.io/catastro/',
  ],
  [
    'Instalaciones Eléctricas Certificadas (ver ayuda dentro de la sub aplicación)',
    'https://instalaciones-jaz.vercel.app/',
  ],
];

export const WA_NUMBER = '5493525509715';
export const PAYMENT_ALIAS = 'jime.z.mp';


export interface ArqTask {
  id: number;
  k: number; // 0: Proyecto/dir, 5: Art.116, 1..4: R63
  c: number; // 1 or 2
  d: number; // index into DEST
  z: number; // 0 or 1
  cub: string;
  semi: string;
  man: string;
  av: string;
  e: number; // 60, 40, 20, 5, 0
  dt: boolean;
  ct: boolean;
  rep116: boolean;
  alz: boolean;
  econ: boolean;
  tram: boolean;
  adm: boolean;
  ph: boolean;
  rd: number; // 0..3
}

export interface IngTask {
  id: number;
  t: number; // 0, 1, 2
  c: number; // 0, 1, 2
  m: string;
  x: string;
  y: string;
  e: number; // 70, 40, 10, 0
  av: string;
  d: boolean;
  rep116: boolean;
}

export interface UnitItem {
  id: number;
  s: number;
  q: string;
}

export interface Art28State {
  dg: string;
  dt: string;
  dv: string;
}

export interface AppState {
  // Datos personales y propiedad
  pn: string;
  pm: string;
  pe: string;
  cn: string;
  cc: string;
  cd: string;
  pu: string;
  pl: string;
  pc: string;
  pd: string;
  ps: string;
  // Parámetros
  T: string;
  rc: string;
  rr: string;
  rk: string;
  r1: string;
  r2: string;
  r3: string;
  // Arquitectura
  arqTasks: ArqTask[];
  // Mensuras
  u_t: number;
  te: number;
  u_lu: string;
  u_p: string;
  u_sm: string;
  u_cp: string;
  u_vv: string;
  u_sub: boolean;
  u_ph: boolean;
  u_nl: string;
  u_ir: number;
  u_am: boolean;
  u_cuf: string;
  u_np: string;
  u_sct: string;
  // Rural
  r_l: string;
  r_vv: string;
  r_sp: boolean;
  r_j: boolean;
  // Topografía
  tm: number;
  tq: string;
  tk: number;
  tc: boolean;
  tv: string;
  // Items
  itemsM: UnitItem[];
  itemsP: UnitItem[];
  // Tasaciones
  t_t: number;
  t_v: string;
  t_x: boolean;
  t_j: boolean;
  t_a: boolean;
  // Pericias y rep
  v112: string;
  v109: string;
  j109: number;
  v111: string;
  rt: number;
  rc_v: string;
  rc_a: string;
  // Ingeniería
  ingTasks: IngTask[];
  // Art 28 per tab (1..5)
  a28: Record<number, Art28State>;
}

export function createInitialArqTask(id: number): ArqTask {
  return {
    id,
    k: 0,
    c: 1,
    d: 0,
    z: 0,
    cub: '',
    semi: '',
    man: '',
    av: '100',
    e: 60,
    dt: true,
    ct: false,
    rep116: false,
    alz: false,
    econ: false,
    tram: false,
    adm: false,
    ph: false,
    rd: 0,
  };
}

export function createInitialIngTask(id: number): IngTask {
  return {
    id,
    t: 0,
    c: 0,
    m: '',
    x: '',
    y: '',
    e: 70,
    av: '100',
    d: true,
    rep116: false,
  };
}

export function createInitialState(): AppState {
  return {
    pn: '',
    pm: '',
    pe: '',
    cn: '',
    cc: '',
    cd: '',
    pu: '',
    pl: '',
    pc: '',
    pd: '',
    ps: '',
    T: '972.000',
    rc: '18',
    rr: '27',
    rk: '5',
    r1: '25',
    r2: '50',
    r3: '150',
    arqTasks: [createInitialArqTask(1)],
    u_t: 0,
    te: 0,
    u_lu: '',
    u_p: '0',
    u_sm: '0',
    u_cp: '1',
    u_vv: '',
    u_sub: false,
    u_ph: false,
    u_nl: '0',
    u_ir: 0,
    u_am: false,
    u_cuf: '0',
    u_np: '1',
    u_sct: '0',
    r_l: '',
    r_vv: '',
    r_sp: false,
    r_j: false,
    tm: 0,
    tq: '',
    tk: 8623,
    tc: false,
    tv: '',
    itemsM: [{ id: 1, s: 0, q: '0' }],
    itemsP: [{ id: 1, s: 0, q: '0' }],
    t_t: 0,
    t_v: '',
    t_x: false,
    t_j: false,
    t_a: false,
    v112: '',
    v109: '',
    j109: 0,
    v111: '',
    rt: 0,
    rc_v: '',
    rc_a: '',
    ingTasks: [createInitialIngTask(1)],
    a28: {
      1: { dg: '0', dt: '0', dv: '0' },
      2: { dg: '0', dt: '0', dv: '0' },
      3: { dg: '0', dt: '0', dv: '0' },
      4: { dg: '0', dt: '0', dv: '0' },
      5: { dg: '0', dt: '0', dv: '0' },
    },
  };
}

export interface LineItem {
  label: string;
  value: number;
}

export interface CalcResult {
  totals: Record<string, number>;
  rdTotal: number;
  arqDetails: Record<number, { k: 0 | 1; h: number; h9?: number; rd?: number; lines: LineItem[] }>;
  ingDetails: Record<number, { h: number; lines: LineItem[] }>;
  urbLines: LineItem[];
  rurLines: LineItem[];
  perLines: LineItem[];
}

const num = (v: string): number => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

export function computeAll(
  state: AppState,
  destList: [string, number][]
): CalcResult {
  const totals: Record<string, number> = {};
  const T0 = parseARS(state.T) || 972000;
  const tf =
    [0, num(state.r1), num(state.r2), num(state.r3)][state.te] / 100 || 0;

  // 1. Arquitectura
  let arqSum = 0;
  let relSum = 0;
  let r109Sum = 0;
  let rdSum = 0;
  const arqDetails: CalcResult['arqDetails'] = {};

  for (const task of state.arqTasks) {
    const dest = destList[task.d] || destList[0];
    let m = parseARS(task.man);
    if (!m) {
      m =
        (num(task.cub) + num(task.semi) / 2) *
        dest[1] *
        T0 *
        (task.z ? 1.1 : 1);
    }

    if (task.k === 0) {
      let H = sc(m, task.c === 1 ? A1 : A2);
      if (task.econ && task.c === 1) H *= 0.5;
      const av = num(task.av) / 100;
      const proj = (H * task.e) / 100;
      const dtVal = task.dt ? H * 0.4 * av * (task.alz ? 0.9 : 1) : 0;
      const ctVal = task.ct ? m * 0.04 * av : 0;
      const repVal = task.dt && task.rep116 ? sc(m, E116) : 0;
      const tram = task.tram ? 0.003 * m : 0;
      const adm = task.adm ? 0.1 * m : 0;
      const hTotal = proj + dtVal + ctVal + repVal + tram + adm;
      arqSum += hTotal;
      arqDetails[task.id] = {
        k: 0,
        h: hTotal,
        lines: [
          { label: 'Monto de obra', value: m },
          { label: 'Honorario base Art. 78', value: H },
          { label: `Proyecto (${task.e}%)`, value: proj },
          { label: `Dirección Técnica (40% s/avance ${num(task.av)}%)`, value: dtVal },
          {
            label: `Conducción Técnica (4% s/monto de obra s/avance ${num(task.av)}%)`,
            value: ctVal,
          },
          { label: 'Representación Técnica (Art. 116)', value: repVal },
          { label: 'Tramitación Art. 86', value: tram },
          { label: 'Administración', value: adm },
        ].filter((x) => x.value > 0),
      };
    } else if (task.k === 5) {
      const H116 = sc(m, E116);
      arqSum += H116;
      arqDetails[task.id] = {
        k: 0,
        h: H116,
        lines: [
          { label: 'Monto de obra', value: m },
          { label: 'Representación Técnica (Art. 116)', value: H116 },
        ].filter((x) => x.value > 0),
      };
    } else {
      const r = R63[task.k - 1];
      let H = m ? Math.max(r.m, sc(m, r.t)) : 0;
      if (task.ph) H *= 1.15;
      const h9 = sc(m, E109);
      const sp = num(task.cub) + num(task.semi);
      let rp = 0;
      if (task.rd === 0) {
        rp = sp <= 100 ? 0.25 : sp <= 200 ? 0.5 : sp <= 300 ? 0.75 : 1;
      } else if (task.rd === 1) {
        rp = sp <= 400 ? 0.5 : 1;
      } else if (task.rd === 3) {
        rp = 1;
      }
      const rd = (m * rp) / 100;
      relSum += H;
      r109Sum += h9;
      rdSum += rd;
      arqDetails[task.id] = {
        k: 1,
        h: H,
        h9,
        rd,
        lines: [
          { label: 'Valor de la obra relevada', value: m },
          { label: 'Honorarios según Res. CIC', value: H },
          { label: 'Estudio técnico Art. 109 (obligatorio)', value: h9 },
          {
            label: `Registro Diferenciado ${rp}% s/obra (aporte CIC, no es honorario)`,
            value: rd,
          },
        ].filter((x) => x.value > 0),
      };
    }
  }
  totals.arq = arqSum;
  totals.rel = relSum;
  totals.r109 = r109Sum;

  // 2. Mensura urbana
  const LU = num(state.u_lu);
  const P = num(state.u_p);
  const A56 = sc(parseARS(state.u_vv), L56);
  const comb = state.u_sub || state.u_ph;
  const nl = num(state.u_nl);
  const ex = Math.max(0, nl - 10);
  const HM = LU ? Math.max(2305 * (LU + P) + A56, 875540) : 0;
  let HS = 0;
  let HP = 0;
  if (state.u_sub && nl > 0) {
    HS = state.u_ir ? 169701 + ex * 26203 : 96188 + ex * 16594;
    if (state.u_am) {
      HS += state.u_ir ? 306131 + ex * 52489 : 201166 + ex * 26203;
    }
  }
  if (state.u_ph) {
    const np = num(state.u_np);
    HP =
      (0.35 * num(state.u_cuf) +
        (np <= 1 ? 0.003 : np <= 4 ? 0.005 : 0.007) * num(state.u_sct)) *
      T0;
  }
  const HE = (HM + HS + HP) * tf;
  const HD = comb ? 0 : GAB * Math.ceil(num(state.u_cp) / 5) + 437395;
  const HJ = state.u_t === 1 ? (HM + HE + HD) * 0.25 : 0;
  let HT = 0;
  if (LU) {
    HT = HM + HS + HP + HE + HD + HJ;
    if (!comb) HT = Math.max(HT, 2 * GAB + 2 * TER1);
  }
  totals.urb = HT;
  const urbLines: LineItem[] = [
    { label: 'HM · Mensura (Art. 53 + A56)', value: HM },
    { label: 'Subdivisión (Art. 52)', value: HS },
    { label: 'Subdivisión en PH', value: HP },
    { label: 'HAETU · terreno (Art. 57)', value: HE },
    { label: 'HAMD · DGC Res. 793/17', value: HD },
    { label: 'HATP · judicial/administrativo (+25%)', value: HJ },
  ].filter((x) => x.value > 0);

  // 3. Mensura rural
  const L = num(state.r_l);
  let HR = 0;
  let rurLines: LineItem[] = [];
  if (L) {
    const b =
      262445 +
      131181 * L +
      (state.r_sp ? 96202 * L : 0) +
      sc(parseARS(state.r_vv), L56);
    const e = b * tf;
    const j = state.r_j ? 0.25 * (b + e) : 0;
    HR = b + e + j;
    rurLines = [
      { label: 'Base a + b·L + A', value: b },
      { label: 'Recargo terreno', value: e },
      { label: 'Judicial', value: j },
    ].filter((x) => x.value > 0);
  }
  totals.rur = HR;

  // 4. Topografía
  const tm = state.tm;
  const q = num(state.tq);
  let Htop = 0;
  if (q > 0 || tm === 4) {
    const b4 = [1722, 4930, 4930, 9776][tm];
    if (tm < 4) {
      Htop = 323627 + b4 * q;
    } else if (tm === 4) {
      Htop =
        (489898 + state.tk * Math.sqrt(q)) * (state.tc ? 0.8 : 1) +
        sc(parseARS(state.tv), L56);
    } else if (tm === 5) {
      const tiers: [number, number][] = [
        [100, 524877],
        [200, 3124],
        [200, 2624],
        [500, 2138],
        [1e9, 1555],
      ];
      let rest = q - 100;
      Htop = 524877;
      for (const [n, pr] of tiers.slice(1)) {
        const u = Math.min(Math.max(rest, 0), n);
        Htop += u * pr;
        rest -= u;
      }
    } else if (tm === 6) {
      Htop = 104978 * q;
    } else if (tm === 7) {
      Htop = 244949 * Math.min(q, 20) + 209956 * Math.max(q - 20, 0);
    } else {
      Htop = 349913 * Math.min(q, 20) + 279928 * Math.max(q - 20, 0);
    }
  }
  totals.top = Htop;

  // 5. Items unitarios
  totals.itm = state.itemsM.reduce(
    (acc, it) => acc + (CAT.m[it.s]?.[1] || 0) * num(it.q),
    0
  );
  totals.itp = state.itemsP.reduce(
    (acc, it) => acc + (CAT.p[it.s]?.[1] || 0) * num(it.q),
    0
  );

  // 6. Tasaciones
  const ts = TAS[state.t_t] || TAS[0];
  const tv = parseARS(state.t_v);
  let tH = 0;
  if (tv) {
    tH = Math.max(ts[1], sc(tv, mk(LT, ts[2])));
    const isDanos = state.t_t === 8;
    if (!isDanos && state.t_x) tH *= 1.5;
    if (isDanos && state.t_a) tH *= 1.25;
    if (state.t_j) tH *= 1.25;
  }
  totals.tas = tH;

  // 7. Peritajes & Representación técnica
  const v112 = parseARS(state.v112);
  const v109 = parseARS(state.v109);
  const h112 = v112 ? Math.max(509102, sc(v112, E112)) : 0;
  const h109 = sc(v109, E109) * (1 + state.j109 / 100);
  const h111 = parseARS(state.v111) * 0.1;
  totals.per = h112 + h109 + h111;
  const perLines: LineItem[] = [
    { label: 'Peritaje Art. 112', value: h112 },
    { label: 'Estudio Art. 109', value: h109 },
    { label: 'Asistencia técnica Art. 111', value: h111 },
  ].filter((x) => x.value > 0);

  const rv = parseARS(state.rc_v);
  const hr = rv
    ? (sc(rv, state.rt === 2 ? E18 : E116) +
        (state.rt === 2 ? 0 : 0.01 * parseARS(state.rc_a))) *
      (state.rt === 1 ? 0.8 : 1)
    : 0;
  totals.rep = hr;

  // 8. Ingeniería
  let ingSum = 0;
  const ingDetails: CalcResult['ingDetails'] = {};
  for (const task of state.ingTasks) {
    const mi = parseARS(task.m);
    const x = parseARS(task.x);
    const y = parseARS(task.y);
    let hi = 0;
    if (task.t === 2) {
      const tot = x + y;
      if (tot) {
        hi =
          (sc(tot, mk(L2, II[task.c])) * x) / tot +
          (sc(tot, mk(L2, IC[task.c])) * y) / tot;
      }
    } else {
      hi = sc(mi, mk(L2, (task.t ? IK : IC)[task.c]));
    }
    const av = num(task.av) / 100;
    const hid = (hi * task.e) / 100;
    const hdi = task.d ? hi * 0.3 * av : 0;
    const hrep = task.rep116 ? sc(task.t === 2 ? x + y : mi, E116) : 0;
    const hTotal = hid + hdi + hrep;
    ingSum += hTotal;
    ingDetails[task.id] = {
      h: hTotal,
      lines: [
        { label: 'Honorario completo base', value: hi },
        { label: `Proyecto / etapas (${task.e}%)`, value: hid },
        { label: `Dirección (30% s/avance ${num(task.av)}%)`, value: hdi },
        { label: 'Representación Técnica (Art. 116)', value: hrep },
      ].filter((l) => l.value > 0),
    };
  }
  totals.ing = ingSum;

  // 9. Art. 28
  for (let n = 1; n <= 5; n++) {
    const a = state.a28[n];
    const dt = num(a.dt);
    totals['a28' + n] =
      GAB * num(a.dg) +
      TER1 * Math.min(dt, 10) +
      TER2 * Math.min(Math.max(dt - 10, 0), 20) +
      TER3 * Math.max(dt - 30, 0) +
      VIAJE * num(a.dv);
  }

  return {
    totals,
    rdTotal: rdSum,
    arqDetails,
    ingDetails,
    urbLines,
    rurLines,
    perLines,
  };
}

export interface AportesSummary {
  h: number;
  hr: number;
  rd: number;
  cb: number;
  cr: number;
  co: number;
  g: number;
}

export function computeAportes(
  keys: string[],
  result: CalcResult,
  state: AppState
): AportesSummary {
  let h = 0;
  for (const k of keys) {
    h += result.totals[k] || 0;
  }
  const hr =
    (keys.includes('rel') ? result.totals.rel || 0 : 0) +
    (keys.includes('r109') ? result.totals.r109 || 0 : 0);
  const rd = keys.includes('arq') ? result.rdTotal || 0 : 0;
  const rc = num(state.rc);
  const rr = num(state.rr);
  const rk = num(state.rk);
  const cb = ((h - hr) * rc) / 100;
  const cr = (hr * rr) / 100;
  const co = (h * rk) / 100;
  return {
    h,
    hr,
    rd,
    cb,
    cr,
    co,
    g: h + cb + cr + co + rd,
  };
}

export function getAportesLines(
  a: AportesSummary,
  state: AppState
): LineItem[] {
  const lines: LineItem[] = [
    { label: 'Honorarios', value: a.h },
    { label: `Aporte Caja Ley 8470 (${state.rc || 0}%)`, value: a.cb },
  ];
  if (a.hr > 0) {
    lines.push({
      label: `Aporte Caja Ley 8470 relevamientos (${state.rr || 0}%)`,
      value: a.cr,
    });
  }
  lines.push({
    label: `CIC · Visado Colegio (${state.rk || 0}%)`,
    value: a.co,
  });
  if (a.rd > 0) {
    lines.push({
      label: 'CIC · Registro Diferenciado (Acta Acuerdo 9)',
      value: a.rd,
    });
  }
  return lines;
}
