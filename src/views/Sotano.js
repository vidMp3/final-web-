import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Reloj } from '../core/Reloj.js';
import { Cuarto } from '../components/Cuarto.js';
import { Banda } from '../components/Banda.js';
import { Publico } from '../components/Publico.js';
import { Post } from '../components/Post.js';

// ============================================================
// views/Sotano.js · el DIRECTOR · #ESTADO
// Aquí se controla todo lo que pasa: carta → entrar → historia → volver.
// Crea los componentes (Cuarto, Banda, Publico, Post), escucha los eventos
// y en cada cuadro mueve la cámara y avisa a los componentes.
// Etiquetas aquí: #ESTADO #CAMARA #RESPONSIVO #GSAP #SCROLL #EVENTOS #TECLADO
//   #RAYCASTER #ACORDE #LEVANTAR #FINAL #EXPLORAR #AUDIO
// (busca una #ETIQUETA en todo el proyecto con Cmd+Shift+F; la lista está en el README)
// ============================================================

// #CAMARA en la carta: dónde está y a dónde mira (x, y, z)
const POSTAL = { pos: [0, 2.3, 10.5], mira: [0, 1.2, 0] };
// #CAMARA de cada momento de la historia; energia = qué tan fuerte se mueve el pit
const TOMAS = [
  { pos: [1.2, 3.4, 9.5], mira: [-1.4, 1.1, 0], energia: 0.35 },   // 01 la escalera
  { pos: [-0.2, 1.5, 3.0], mira: [-0.9, 1.15, -1.8], energia: 0.6 }, // 02 el primer acorde
  { pos: [-0.4, 2.7, 6.6], mira: [-0.5, 0.5, 2.2], energia: 1 },    // 03 el pit
  { pos: [-3.0, 4.2, 10.5], mira: [0.8, 1.2, 0], energia: 0.7 },    // 04 la calle
];
// atajo: $('#id') = document.querySelector('#id')
const $ = (s) => document.querySelector(s);

export class Sotano {
  constructor(mundo, calidad, audio) {
    this.mundo = mundo;
    this.audio = audio;
    // aquí se crean el cuarto, la banda, el público y el filtro (components/)
    const contexto = { mundo, escena: mundo.escena, camara: mundo.camara, calidad };
    this.componentes = [Cuarto, Banda, Publico, Post].map((C) => new C(contexto));
    [this.cuarto, this.banda, this.publico, this.post] = this.componentes;

    // #ESTADO en qué parte vas. Pasa así:
    //   postal → (rueda) deslizando → entrando → cronica → saliendo → postal
    //   postal → (botón Entrar) entrando → ...
    this.estado = 'postal';
    this.apertura = { p: 0 };   // 0 = carta, 1 = pantalla completa
    this.toma = { i: 0 };       // momento actual de la historia
    this.mouse = new THREE.Vector2();   // mouse de -1 a 1 (para la cámara y el #RAYCASTER)
    this.rayo = new THREE.Raycaster();
    this.pos = new THREE.Vector3(...POSTAL.pos);
    this.mira = new THREE.Vector3(...POSTAL.mira);
    // #LEVANTAR
    this.sosteniendo = false;   // si está presionado el botón o Espacio
    this.progresoMano = 0;      // la barra, de 0 a 1
    this.levantado = false;
    // #TRANCAZO golpe de cámara al tocar el amp (como un empujón en el moshpit)
    this.trancazo = 0;                  // 1 = recién te pegaron, baja a 0
    this.empujon = new THREE.Vector2(); // de qué lado te pegaron
    // #SCROLL
    this.objetivo = 0;          // hasta dónde quiere llegar la rueda en la entrada (0 a 1)
    this.quieto = 0;            // segundos sin mover la rueda
    this.bloqueo = 0;           // al llegar a la historia, la rueda no hace nada un momento
    this.salida = 0;            // cuánto has subido con la rueda arriba de todo
    this.ultimaSalida = 0;

    // #EXPLORAR girar la cámara con el mouse (OrbitControls de three.js)
    this.explorando = false;
    this.orbita = new OrbitControls(mundo.camara, mundo.renderer.domElement);
    this.orbita.enabled = false;
    mundo.renderer.domElement.style.touchAction = '';
    this.orbita.enableDamping = true;
    this.orbita.enablePan = false;
    this.orbita.minDistance = 2.5;
    this.orbita.maxDistance = 11;
    this.orbita.maxPolarAngle = Math.PI * 0.47;   // no deja bajar del piso

    this.escuchar();
    this.enmarcar();
    // #RESPONSIVO al cambiar el tamaño se ajustan los componentes y la carta
    mundo.alRedimensionar((w, h) => { this.componentes.forEach((c) => c.redimensionar(w, h)); this.enmarcar(); });
    // #ANIMACION actualizar() corre en cada cuadro
    Reloj.agregar((dt, t) => this.actualizar(dt, t));
  }

  // #CARGA espera a que cada componente cargue lo suyo
  cargar(cargador) {
    return Promise.all(this.componentes.map((c) => c.cargar(cargador)));
  }

  // #RESPONSIVO aquí se hace la carta: se recorta la escena (clip-path) y se acomoda el marco
  // la carta mide 1 x 1.55 y cabe en cualquier pantalla; apertura.p = 0 es carta, 1 es pantalla completa
  enmarcar() {
    const alto = Math.min(innerHeight * 0.82, innerWidth * 0.86 * 1.55);
    const ancho = alto / 1.55;
    const resto = 1 - this.apertura.p;
    const x = ((innerWidth - ancho) / 2) * resto;
    const y = ((innerHeight - alto) / 2) * resto;
    this.mundo.renderer.domElement.style.clipPath = `inset(${y}px ${x}px)`;
    const carta = $('#portada').style;
    carta.width = `${ancho - 28}px`;
    carta.bottom = `${(innerHeight - alto) / 2 + 4}px`;
    carta.setProperty('--ancho', `${ancho}px`);
    Object.assign($('#marco').style, {
      left: `${x}px`, top: `${y}px`, width: `${innerWidth - 2 * x}px`, height: `${innerHeight - 2 * y}px`,
      opacity: Math.min(1, resto * 3),
    });
    // el collage se desvanece al entrar
    // $('#muro').style.opacity = resto;
  }

  // #GSAP animación de entrada: se va el texto, se abre la carta y la imagen se sacude
  // es una línea de tiempo en pausa: el botón la reproduce, la rueda la arrastra (#SCROLL)
  crearEntrada() {
    this.linea?.kill();
    this.linea = gsap.timeline({ paused: true, onComplete: () => this.abrirCronica() })
      .to('#portada', { autoAlpha: 0, y: 30, duration: 0.45, ease: 'power2.in' })
      .to(this.apertura, { p: 1, duration: 1.8, ease: 'expo.inOut', onUpdate: () => this.enmarcar() }, 0.25)
      .add(() => { this.post.golpear(); this.cuarto.golpe = 1; }, 0.8);
    if (this.post.filtro) this.linea.to(this.post.filtro.uniforms.uFotocopia, { value: 0.7, duration: 1.6, ease: 'power2.inOut' }, 0.7);
  }

  // #ESTADO botón Entrar (también Enter y ↓)
  entrar() {
    if (!$('#telon').classList.contains('fuera')) return;
    if (this.estado === 'postal') this.crearEntrada();
    else if (this.estado !== 'deslizando') return;
    this.estado = 'entrando';
    this.audio.empezar();
    $('#entrar').blur();
    $('#portada').inert = true;
    this.linea.play();
  }

  // #SCROLL aquí se entra con la rueda del mouse (o arrastrando el dedo)
  deslizar(delta) {
    if (!$('#telon').classList.contains('fuera')) return;
    if (this.explorando) return;
    if (this.estado === 'cronica') return this.subirALaCarta(delta);
    if (this.estado === 'postal' && delta <= 0) return;
    if (this.estado === 'postal') { this.crearEntrada(); this.estado = 'deslizando'; this.objetivo = 0; }
    if (this.estado !== 'deslizando') return;
    this.objetivo = THREE.MathUtils.clamp(this.objetivo + delta / (innerHeight * 1.5), 0, 1);
    this.quieto = 0;
  }

  // #SCROLL subir con la rueda hasta arriba regresa a la carta
  subirALaCarta(delta) {
    const ahora = performance.now();
    if (delta >= 0 || scrollY > 0 || ahora < this.bloqueo) { this.salida = 0; return; }
    if (ahora - this.ultimaSalida > 300) this.salida = 0;
    this.ultimaSalida = ahora;
    this.salida -= delta;
    if (this.salida > innerHeight * 0.3) { this.salida = 0; this.volver(); }
  }

  // #SCROLL la animación sigue a la rueda; si la sueltas a más del 35 % termina de entrar
  // 1 - Math.exp(-8 * dt) = acercarse suave, igual con cualquier fps
  seguirRueda(dt) {
    this.quieto += dt;
    if (this.quieto > 0.25) {
      if (this.objetivo >= 0.35) return this.entrar();
      this.objetivo = 0;
    }
    if (this.objetivo >= 1) return this.entrar();
    const p = this.linea.progress();
    this.linea.progress(p + (this.objetivo - p) * (1 - Math.exp(-8 * dt)));
    if (this.objetivo === 0 && this.linea.progress() < 0.002) {
      this.linea.progress(0);
      this.estado = 'postal';
    }
  }

  // #ESTADO aquí aparece la historia
  abrirCronica() {
    if (this.estado !== 'entrando') return;
    this.estado = 'cronica';
    this.bloqueo = performance.now() + 800;
    document.body.classList.remove('postal');
    const c = $('#cronica');
    c.inert = false;
    $('#volver').hidden = false;
    $('#explorar').hidden = false;
    scrollTo(0, 0);
    gsap.fromTo(c, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' });
    this.leerScroll();
  }

  // #GSAP animación de regreso a la carta (la entrada al revés); también Esc y ↑
  volver() {
    if (this.estado !== 'cronica') return;
    if (this.explorando) this.explorar(false);
    this.estado = 'saliendo';
    this.audio.efecto('click');
    this.audio.nivel(0, 1);
    this.audio.afuera(false);
    $('#cronica').inert = true;
    $('#volver').hidden = true;
    $('#explorar').hidden = true;
    this.linea?.kill();
    this.linea = gsap.timeline({ onComplete: () => { this.estado = 'postal'; $('#portada').inert = false; this.reiniciarMano(); } })
      .to('#cronica', { autoAlpha: 0, duration: 0.35, ease: 'power1.in' })
      .add(() => { scrollTo(0, 0); document.body.classList.add('postal'); this.toma.i = 0; })
      .to(this.apertura, { p: 0, duration: 1.4, ease: 'expo.inOut', onUpdate: () => this.enmarcar() })
      .to('#portada', { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, '-=0.4');
    if (this.post.filtro) this.linea.to(this.post.filtro.uniforms.uFotocopia, { value: 1, duration: 1.2, ease: 'power2.inOut' }, 0.35);
  }

  // #SCROLL aquí se ve en qué momento de la historia vas (cada momento mide una pantalla)
  leerScroll() {
    if (this.estado !== 'cronica') return;
    const i = Math.max(0, Math.min(TOMAS.length - 1, Math.round(scrollY / innerHeight)));
    if (i === this.toma.i) return;
    this.toma.i = i;
    this.audio.efecto('click', 0.4);
    // #AUDIO en la calle el sonido se oye desde afuera
    const calle = i === 3;
    this.audio.afuera(calle);
    this.audio.nivel(calle ? 0.35 : 0.5);
    if (calle) this.audio.efecto('zumbido', 0.12);
    // #GSAP aquí entra el texto del momento (uno tras otro: stagger)
    gsap.fromTo(`.momento[data-toma="${i}"] > *`, { x: -24, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power3.out', overwrite: true });
  }

  // #ACORDE aquí se toca: suena, vibran los amps, tiembla el foco y se sacude la imagen
  rasgar() {
    if (this.estado !== 'cronica') return;
    if (!this.audio.protagonista('acorde', 0.8)) return;
    this.banda.golpe = this.cuarto.golpe = 1;
    this.post.golpear();
    this.post.aturdir();   // #ATURDIR la imagen se nubla y se ve doble un momento
    // #TRANCAZO te pegan de un lado al azar: la cámara sale volando y tiembla
    const ang = Math.random() * Math.PI * 2;
    this.empujon.set(Math.cos(ang), Math.sin(ang) * 0.6);
    this.trancazo = 1;
    document.body.classList.remove('trancazo');
    void document.body.offsetWidth;   // reinicia la animación CSS si pegas seguido
    document.body.classList.add('trancazo');
  }

  // #LEVANTAR mantener presionado para levantarlo (solo en el pit, momento 03)
  sostener(si) {
    this.sosteniendo = si && this.estado === 'cronica' && this.toma.i === 2 && !this.levantado;
  }

  // #FINAL #LEVANTAR aquí se levanta y cambia el texto del final
  levantarlo() {
    this.levantado = true;
    this.sosteniendo = false;
    this.audio.efecto('levantar', 0.9);
    this.cuarto.golpe = 1;
    gsap.to(this.publico, { subida: 1, duration: 0.9, ease: 'back.out(1.6)' });
    $('#levantar').disabled = true;
    $('#levantar .etiqueta').textContent = 'Ya está de pie';
    $('#estado').textContent = 'Un gesto con la cabeza y regresa al círculo.';
    $('#final').textContent = 'Sales con la playera empapada. Desde la escalera alguien te grita «gracias»: es a quien levantaste. No sabes su nombre. El próximo viernes regresas.';
  }

  // #FINAL aquí se reinicia (vuelve a estar en el piso y regresa el final triste)
  reiniciarMano() {
    this.levantado = false;
    this.progresoMano = this.publico.subida = 0;
    $('#levantar').disabled = false;
    $('#levantar .etiqueta').innerHTML = 'Mantén para levantarlo <kbd>Espacio</kbd>';
    $('#estado').textContent = 'Sigue en el piso.';
    $('#final').textContent = 'Sales antes de que acabe. Abajo, el círculo sigue girando. Alguien se quedó esperando una mano.';
  }

  // #AUDIO botón de sonido (tecla M)
  silenciar() {
    const mudo = this.audio.alternarMute();
    $('#mute').setAttribute('aria-pressed', mudo);
    $('#mute').innerHTML = `Sonido: ${mudo ? 'no' : 'sí'} <kbd>M</kbd>`;
  }

  // #EXPLORAR aquí se activa o quita el modo explorar (se esconde el texto); botón o tecla E
  explorar(si = !this.explorando) {
    if (si && this.estado !== 'cronica') return;
    this.explorando = si;
    document.documentElement.classList.toggle('explorando', si);
    $('#explorar').innerHTML = si ? 'Ver texto <kbd>E</kbd>' : 'Explorar <kbd>E</kbd>';
    $('#explorar').setAttribute('aria-pressed', si);
    $('#pista-explorar').hidden = !si;
    if (si) {
      this.orbita.target.set(0, 1.1, 0.6);
      this.orbita.enabled = true;
      this.orbita.update();
    } else {
      // la cámara regresa suave a su lugar
      this.orbita.enabled = false;
      this.pos.copy(this.mundo.camara.position);
      this.mira.copy(this.orbita.target);
    }
  }

  // #EVENTOS aquí están todos los clics, teclas, rueda y touch
  escuchar() {
    // botones
    $('#entrar').addEventListener('click', () => this.entrar());
    $('#volver').addEventListener('click', () => this.volver());
    $('#mute').addEventListener('click', () => this.silenciar());
    $('#explorar').addEventListener('click', () => this.explorar());
    $('#rasgar').addEventListener('click', () => this.rasgar());
    $('#otra').addEventListener('click', () => { this.reiniciarMano(); scrollTo({ top: 0, behavior: 'smooth' }); });
    // #LEVANTAR mantener presionado para levantar
    const mano = $('#levantar');
    mano.addEventListener('pointerdown', () => this.sostener(true));
    for (const e of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) mano.addEventListener(e, () => this.sostener(false));
    // #SCROLL scroll y rueda (passive:false deja frenar la rueda al llegar a la historia)
    addEventListener('scroll', () => this.leerScroll(), { passive: true });
    addEventListener('wheel', (e) => {
      if (this.estado === 'cronica' && performance.now() < this.bloqueo) e.preventDefault();
      this.deslizar(e.deltaY * (e.deltaMode === 1 ? 16 : 1));
    }, { passive: false });
    // #RESPONSIVO dedo en celular: arrastrar funciona como la rueda
    let dedo = null;
    addEventListener('touchstart', (e) => { dedo = e.touches[0].clientY; }, { passive: true });
    addEventListener('touchmove', (e) => {
      const y = e.touches[0].clientY;
      if (dedo !== null) this.deslizar((dedo - y) * 2);
      dedo = y;
    }, { passive: true });
    for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => this.audio.ctx.resume(), { passive: true });
    // #TECLADO aquí se declara qué hace cada tecla
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyM') this.silenciar();   // M = silencio
      if (e.code === 'KeyE' && !e.repeat) this.explorar();   // E = explorar
      if (e.code === 'Escape') { if (this.explorando) this.explorar(false); else this.volver(); }   // Esc = salir de explorar o regresar a la carta
      if (e.code === 'KeyA' && !e.repeat) this.rasgar();   // A = tocar el acorde
      if (e.code === 'Enter' && this.estado === 'postal' && e.target === document.body) this.entrar();   // Enter = entrar
      // ↓ = entrar, ↑ = regresar a la carta
      const abajo = e.code === 'ArrowDown' || e.code === 'PageDown';
      const arriba = e.code === 'ArrowUp' || e.code === 'PageUp';
      if (abajo && this.estado === 'postal' && !e.repeat) { e.preventDefault(); this.entrar(); }
      if (arriba && this.estado === 'cronica' && !this.explorando && scrollY <= 0 && !e.repeat) { e.preventDefault(); this.volver(); }
      // Espacio = mantener para levantarlo
      const enMano = e.code === 'Space' || (e.code === 'Enter' && e.target === mano);
      if (enMano && this.estado === 'cronica' && this.toma.i === 2) { e.preventDefault(); this.sostener(true); }
    });
    // al soltar Espacio se deja de levantar
    addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') this.sostener(false); });
    // posición del mouse
    addEventListener('pointermove', (e) => this.mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
    // #ACORDE #RAYCASTER clic en un amplificador toca el acorde (si no estabas arrastrando)
    let inicio = { x: 0, y: 0 };
    addEventListener('pointerdown', (e) => { inicio = { x: e.clientX, y: e.clientY }; });
    addEventListener('click', (e) => {
      const arrastre = Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 6;
      if (!arrastre && !e.target.closest('button') && this.banda.encima) this.rasgar();
    });
  }

  // #ANIMACION esto corre en cada cuadro (lo llama core/Reloj.js)
  actualizar(dt, t) {
    if (this.estado === 'deslizando') this.seguirRueda(dt);

    const dentro = this.estado === 'cronica';
    const toma = dentro ? TOMAS[this.toma.i] : null;
    const suave = 1 - Math.exp(-2.2 * dt);

    if (this.explorando) {
      // #EXPLORAR la cámara se mueve con el mouse
      this.orbita.update();
    } else {
      // #CAMARA aquí se mueve suave hacia la toma del momento (lerp = acercarse un poco cada cuadro)
      // #RESPONSIVO en pantallas angostas la cámara se aleja para que quepa la escena
      const p = dentro ? 1 : this.apertura.p;
      const angosto = innerWidth < 700;
      const asomo = 1 - p;
      if (toma) _v.set(...toma.pos); else _v.set(...POSTAL.pos).lerp(_a.set(...TOMAS[0].pos), p);
      // el mouse mueve un poco la cámara
      _v.x += this.mouse.x * (0.35 - 0.95 * asomo);
      _v.y += this.mouse.y * (0.18 + 0.5 * asomo);
      if (angosto) _v.z += 2.5 * p;
      this.pos.lerp(_v, suave);
      if (toma) _v.set(...toma.mira); else _v.set(...POSTAL.mira).lerp(_a.set(...TOMAS[0].mira), p);
      if (angosto) _v.x = this.toma.i === 1 && dentro ? -2 : 0;
      _v.x += this.mouse.x * 3.2 * asomo;
      _v.y += this.mouse.y * 1.3 * asomo;
      this.mira.lerp(_v, suave);
      this.mundo.camara.position.copy(this.pos);
      this.mundo.camara.lookAt(this.mira);
    }
    this.sacudir(dt, t);
    // el pit se mueve más o menos según el momento
    this.publico.energia += ((dentro ? toma.energia : 0.2) - this.publico.energia) * suave;

    // #RAYCASTER aquí se detecta si el mouse está sobre un amplificador
    // (se lanza un rayo desde la cámara por el punto del mouse y se ve qué toca)
    this.rayo.setFromCamera(this.mouse, this.mundo.camara);
    this.banda.encima = this.estado === 'cronica' && this.rayo.intersectObjects(this.banda.amps, true).length > 0;
    document.body.style.cursor = this.banda.encima ? 'pointer' : '';

    // #LEVANTAR aquí se llena la barra en 1.6 s (baja si sueltas)
    if (!this.levantado) {
      if (this.toma.i !== 2) this.sosteniendo = false;
      this.progresoMano = THREE.MathUtils.clamp(this.progresoMano + (this.sosteniendo ? dt / 1.6 : -dt), 0, 1);
      this.publico.subida = this.progresoMano * 0.7;
      if (this.progresoMano >= 1) this.levantarlo();
    }
    $('#levantar .relleno').style.transform = `scaleX(${this.levantado ? 1 : this.progresoMano})`;

    // #ANIMACION se anima cada parte (components/)
    for (const c of this.componentes) c.actualizar(dt, t);
  }
}
// #TRANCAZO aplica el golpe a la cámara: empujón + temblor + giro + zoom de impacto.
// Se suma después de colocar la cámara, así no se acumula de un cuadro a otro.
Sotano.prototype.sacudir = function (dt, t) {
  const cam = this.mundo.camara;
  const k = this.trancazo;
  this.trancazo *= Math.exp(-3.2 * dt);
  const fov = 50 - 9 * k * k;          // el golpe te "mete" la cara: zoom rápido
  if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  if (k < 0.002) return;
  const f = k * k;
  // temblor: varios senos rápidos que no se repiten (se siente caótico)
  const tx = Math.sin(t * 53) * 0.6 + Math.sin(t * 31 + 1.3) * 0.4;
  const ty = Math.sin(t * 47 + 2.1) * 0.6 + Math.sin(t * 29) * 0.4;
  cam.rotateZ((Math.sin(t * 23) * 0.06 + this.empujon.x * 0.12) * f);   // la cabeza se ladea
  if (this.explorando) return;   // con OrbitControls no movemos la posición (se acumularía)
  _v.set(this.empujon.x * 0.45 * f + tx * 0.12 * k, this.empujon.y * 0.3 * f + ty * 0.1 * k, 0)
    .applyQuaternion(cam.quaternion);
  cam.position.add(_v);
};

// vectores reutilizables: no se crea uno nuevo en cada cuadro
const _v = new THREE.Vector3();
const _a = new THREE.Vector3();
