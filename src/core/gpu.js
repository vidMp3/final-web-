// ============================================================
// core/gpu.js · #CALIDAD
// Detecta qué tan potente es la tarjeta de video (tier 0 a 3) leyendo su nombre.
// El tier elige una fila de config/calidad.js.
// Para probar: agrega ?gpu=0 (o 1, 2, 3) a la URL. En la consola sale "[gpu] ... → tier N".
// ============================================================

export function detectarTier() {
  // si la URL trae ?gpu=N, se usa ese
  const forzado = new URLSearchParams(location.search).get('gpu');
  if (forzado !== null) {
    const tier = Math.max(0, Math.min(3, parseInt(forzado, 10) || 0));
    console.log(`[gpu] forzado por la URL → tier ${tier}`);
    return tier;
  }

  // aquí se lee el nombre de la tarjeta de video
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!gl) {
    console.warn('[gpu] sin WebGL → tier 0');
    return 0;
  }
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const nombre = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
  gl.getExtension('WEBGL_lose_context')?.loseContext();

  const movil = /android|iphone|ipad/i.test(navigator.userAgent)
    || (navigator.maxTouchPoints > 1 && /mac/i.test(navigator.platform));   // iPad que dice ser Mac

  // aquí se decide el tier según el nombre (0 = sin tarjeta, 1 = integrada, 2 = normal, 3 = potente)
  let tier = 2;
  if (/swiftshader|llvmpipe|software|basic render/.test(nombre)) tier = 0;
  else if (/(intel).*(hd|uhd) graphics|mali-[gt]\d{2}\b|adreno.*\b[3-5]\d\d\b/.test(nombre)) tier = 1;
  else if (/apple m\d|rtx|radeon rx|geforce gtx 1[0-9]|radeon pro/.test(nombre)) tier = 3;

  // en celular nunca se usa el más alto
  if (movil) tier = Math.min(tier, 2);

  console.log(`[gpu] "${nombre}" → tier ${tier}`);
  return tier;
}
