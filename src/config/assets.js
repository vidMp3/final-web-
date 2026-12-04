// ============================================================
// config/assets.js · #MODELO3D #AUDIO
// Rutas de los archivos que se descargan (están en la carpeta public/).
// Si cambias un audio o el modelo, solo cambias la ruta aquí.
// ============================================================
// BASE_URL sale de vite.config.js (base './'), así las rutas sirven en local y en GitHub Pages
const base = import.meta.env.BASE_URL;

export const assets = {
  // #MODELO3D el amplificador (lo genera tools/modelo.mjs)
  amp: `${base}models/amp.glb`,
  audio: {
    tocada: `${base}audio/tocada.mp3`,       // música de fondo
    acorde: `${base}audio/acorde.mp3`,       // el acorde
    click: `${base}audio/click.mp3`,         // al cambiar de momento
    levantar: `${base}audio/levantar.mp3`,   // al levantar al que cayó
    zumbido: `${base}audio/zumbido.mp3`,     // zumbido de oídos en la calle
  },
};
