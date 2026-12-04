// ============================================================
// main.js · #ARRANQUE
// El primer archivo que corre (index.html lo llama al final).
// Orden: calidad → mundo 3D → sótano → cargar todo → compilar shaders → animar.
// Etiquetas aquí: #ARRANQUE #FUENTES #CALIDAD #CARGA #SHADER #ANIMACION #AUDIO
// (busca una #ETIQUETA en todo el proyecto con Cmd+Shift+F; la lista está en el README)
// ============================================================

// #FUENTES: se instalan con npm (@fontsource) y viajan con la página; no dependen de Google Fonts
import '@fontsource/big-shoulders-display/900';
import '@fontsource/big-shoulders-stencil-display/900';
import '@fontsource/special-elite/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './style.css';
import { assets } from './config/assets.js';
import { elegirCalidad } from './config/calidad.js';
import { detectarTier } from './core/gpu.js';
import { Cargador } from './core/Cargador.js';
import { Mundo } from './core/Mundo.js';
import { Reloj } from './core/Reloj.js';
import { Audio } from './core/Audio.js';
import { Sotano } from './views/Sotano.js';

// 1 · #CALIDAD aquí se elige la calidad según la tarjeta de video
const calidad = elegirCalidad(detectarTier());
// #CARGA aquí se actualiza el % de la pantalla de carga
const numero = document.querySelector('#telon span');
const cargador = new Cargador((p) => { numero.textContent = Math.round(p * 100); });
const audio = new Audio();
// 2 · #ARRANQUE aquí se crea el mundo 3D (renderer, escena, cámara)
const mundo = new Mundo(calidad);
// 3 · #ARRANQUE aquí se crea el sótano con todo lo que tiene adentro (views/Sotano.js)
const sotano = new Sotano(mundo, calidad, audio);

try {
  // 4 · #CARGA aquí se espera a que carguen el modelo, los audios y las fuentes
  await cargador.todo([
    sotano.cargar(cargador),
    audio.cargar(assets.audio, cargador),
    document.fonts.ready,
  ]);
  // 5 · #SHADER aquí se compilan los shaders antes de mostrar (así no se traba la primera vez que se ven)
  await mundo.renderer.compileAsync(mundo.escena, mundo.camara);
  // #ANIMACION aquí arranca el loop (core/Reloj.js)
  Reloj.iniciar(mundo);
  // 6 · #CARGA aquí se quita la pantalla de carga
  document.querySelector('#telon').classList.add('fuera');
  // #AUDIO aquí se activa el sonido con el primer clic o tecla
  // (regla de los navegadores: ninguna página puede sonar antes de que el usuario haga algo)
  const desbloquear = () => audio.ctx.resume();
  for (const e of ['pointerdown', 'keydown', 'touchstart']) addEventListener(e, desbloquear, { once: true, capture: true });
} catch (error) {
  // #CARGA si algo falla al cargar, se avisa en pantalla
  console.error(error);
  document.querySelector('#telon p').textContent = 'No se pudo cargar. Recarga la página.';
}
