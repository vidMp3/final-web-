// ============================================================
// config/calidad.js · #CALIDAD
// Tabla de calidad según el tier de la tarjeta de video (core/gpu.js).
// 0 = lenta, 3 = potente. Cada columna:
//   dpr        resolución (píxeles por punto de pantalla)
//   antialias  bordes suaves
//   limiteFps  tope de cuadros por segundo (null = sin tope)
//   publico    cuántas personas hay en el pit (#INSTANCIAS)
//   post       si hay filtro de fotocopia (#POSTPROCESO)
// ============================================================
const TABLA = [
  { dpr: 1, antialias: false, limiteFps: 30, publico: 24, post: false },
  { dpr: 1, antialias: false, limiteFps: null, publico: 40, post: true },
  { dpr: 1.25, antialias: true, limiteFps: null, publico: 60, post: true },
  { dpr: 1.75, antialias: true, limiteFps: null, publico: 80, post: true },
];

export function elegirCalidad(tier) {
  // aquí se limita la resolución a la de la pantalla (nunca dibuja más píxeles de los que hay)
  return { tier, ...TABLA[tier], dpr: Math.min(TABLA[tier].dpr, window.devicePixelRatio || 1) };
}
