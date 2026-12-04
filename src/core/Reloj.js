// ============================================================
// core/Reloj.js · #ANIMACION
// LOOP de animación: un solo requestAnimationFrame para todo.
// Cada parte que se anima se agrega con Reloj.agregar(fn) y recibe
// dt (segundos desde el cuadro anterior) y t (segundos desde que abrió la página).
// Usar dt hace que todo vaya a la misma velocidad con 30, 60 o 120 fps.
// ============================================================

const inscritos = [];
let mundo = null;
let ultimo = 0;
let ultimoDibujo = 0;

export const Reloj = {
  fps: 0,

  // aquí arranca el loop
  iniciar(m) {
    mundo = m;
    ultimo = ultimoDibujo = performance.now();
    requestAnimationFrame(frame);
  },

  agregar(fn) {
    if (!inscritos.includes(fn)) inscritos.push(fn);
  },

  quitar(fn) {
    const i = inscritos.indexOf(fn);
    if (i >= 0) inscritos.splice(i, 1);
  },
};

// esto corre en cada cuadro
function frame(ahora) {
  requestAnimationFrame(frame);

  // #CALIDAD en computadoras lentas se limita a 30 fps (se salta cuadros)
  const limite = mundo.calidad.limiteFps;
  if (limite && ahora - ultimoDibujo < 1000 / limite - 1) return;
  ultimoDibujo = ahora;

  // dt = segundos desde el cuadro anterior (máximo 0.2 por si la pestaña estuvo escondida)
  const dt = Math.min((ahora - ultimo) / 1000, 0.2);
  ultimo = ahora;
  const t = ahora / 1000;

  // primero se actualiza todo
  for (const fn of [...inscritos]) fn(dt, t);

  // y luego se dibuja
  mundo.render();

  // fps promedio (solo informativo)
  if (dt > 0) Reloj.fps += (1 / dt - Reloj.fps) * 0.05;
}
