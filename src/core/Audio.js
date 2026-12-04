// ============================================================
// core/Audio.js · #AUDIO
// Todo el sonido con la Web Audio API: música, efectos, silencio y filtro.
// Cadena de la música:  musica → fondo → volumen → filtro → oido → maestro → bocinas
// Los efectos van a oido (no pasan por el filtro de la calle).
// oido = otro pasa-bajos que se cierra cuando el amp te aturde (#ATURDIR).
// La usan: main.js (cargar y desbloquear) y views/Sotano.js (cuándo suena qué).
// ============================================================
export class Audio {
  constructor() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    // #AUDIO volumen general (el botón de silencio lo pone en 0)
    this.maestro = this.ctx.createGain();
    // #AUDIO filtro pasa-bajos: quita los agudos para que suene "desde afuera" en la calle
    this.filtro = this.ctx.createBiquadFilter();
    this.filtro.type = 'lowpass';
    this.filtro.frequency.value = 18000;
    // volumen de la música (empieza en silencio)
    this.volumen = this.ctx.createGain();
    this.volumen.gain.value = 0;
    // #ATURDIR pasa-bajos de "tus oídos": normalmente abierto, se cierra tras el acorde
    this.oido = this.ctx.createBiquadFilter();
    this.oido.type = 'lowpass';
    this.oido.frequency.value = 18000;
    this.oido.connect(this.maestro).connect(this.ctx.destination);
    this.volumen.connect(this.filtro).connect(this.oido);
    // volumen que baja cuando suena el acorde
    this.fondo = this.ctx.createGain();
    this.fondo.connect(this.volumen);
    this.buffers = {};
    this.mudo = false;
  }

  // #CARGA aquí se descargan y decodifican los audios (cada uno suma al %)
  cargar(lista, cargador) {
    return Promise.all(Object.entries(lista).map(([nombre, url]) => cargador.contar(
      fetch(url)
        .then((r) => { if (!r.ok) throw new Error(`audio ${url}`); return r.arrayBuffer(); })
        .then((b) => this.ctx.decodeAudioData(b))
        .then((b) => { this.buffers[nombre] = b; }),
    )));
  }

  // #AUDIO aquí empieza la música de fondo (al entrar), en loop
  empezar() {
    this.ctx.resume();
    if (!this.musica) {
      this.musica = this.ctx.createBufferSource();
      this.musica.buffer = this.buffers.tocada;
      this.musica.loop = true;
      this.musica.connect(this.fondo);
      this.musica.start(this.ctx.currentTime + 0.8);
    }
    this.nivel(0.5, 1);
  }

  // sube o baja la música suavemente
  nivel(v, seg = 0.6) {
    this.volumen.gain.setTargetAtTime(v, this.ctx.currentTime, seg / 3);
  }

  // true = suena apagado, como desde la calle
  afuera(si) {
    this.filtro.frequency.setTargetAtTime(si ? 380 : 18000, this.ctx.currentTime, 0.3);
  }

  // aquí suena un efecto una vez
  efecto(nombre, v = 0.7) {
    const s = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    s.buffer = this.buffers[nombre];
    g.gain.value = v;
    s.connect(g).connect(this.oido);
    s.start();
    return { s, g, dur: s.buffer.duration };
  }

  // #ACORDE aquí suena el acorde y la música baja mientras suena ("ducking")
  // Solo suena un acorde a la vez: si ya había uno, se apaga rápido antes del nuevo
  // (antes se empalmaban si dabas varios clics o tecla A seguida).
  protagonista(nombre, v = 0.8) {
    const t = this.ctx.currentTime;
    const ahora = performance.now();
    if (ahora - (this.ultimo || 0) < 120) return false;   // clic doble = un solo golpe
    this.ultimo = ahora;
    this.callar(this.acorde, t);
    const { s, g, dur } = this.efecto(nombre, v);
    this.acorde = { s, g };
    s.onended = () => { if (this.acorde?.s === s) this.acorde = null; };
    const fin = t + dur;
    // el acorde se desvanece al final
    g.gain.setValueAtTime(v, fin - 0.4);
    g.gain.linearRampToValueAtTime(0, fin);
    // la música baja y luego regresa
    const f = this.fondo.gain;
    f.cancelScheduledValues(t);
    f.setValueAtTime(f.value, t);
    f.setTargetAtTime(0.1, t, 0.03);
    f.setTargetAtTime(1, fin - 0.5, 0.35);
    this.aturdir(t);
    return true;
  }

  // apaga un sonido en 60 ms (sin "clic") y lo detiene
  callar(son, t = this.ctx.currentTime) {
    if (!son) return;
    son.g.gain.cancelScheduledValues(t);
    son.g.gain.setValueAtTime(son.g.gain.value, t);
    son.g.gain.linearRampToValueAtTime(0, t + 0.06);
    for (const x of [].concat(son.s)) { try { x.stop(t + 0.07); } catch { /* ya estaba detenido */ } }
  }

  // #ATURDIR después del golpe del amp todo se oye apagado, como con los oídos tapados,
  // y queda un pitido agudo (tinnitus) que se va poco a poco
  aturdir(t = this.ctx.currentTime) {
    const golpe = t + 0.25;     // el primer golpe sí se oye claro
    const o = this.oido.frequency;
    o.cancelScheduledValues(t);
    o.setValueAtTime(o.value, t);
    o.setValueAtTime(Math.max(o.value, 6000), golpe);
    o.exponentialRampToValueAtTime(320, golpe + 0.35);   // se tapan los oídos
    o.setTargetAtTime(18000, golpe + 1.2, 1.1);          // y se destapan lentamente

    // pitido: dos senos casi iguales que "laten" un poco
    this.callar(this.pitido, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.setValueAtTime(0, golpe);
    g.gain.linearRampToValueAtTime(0.05, golpe + 0.4);
    g.gain.setTargetAtTime(0, golpe + 0.9, 0.9);
    g.connect(this.maestro);    // no pasa por oido: el pitido está "dentro de tu cabeza"
    const osc = [3950, 3957].map((hz) => {
      const s = this.ctx.createOscillator();
      s.frequency.value = hz;
      s.connect(g);
      s.start(t);
      s.stop(golpe + 6);
      return s;
    });
    this.pitido = { s: osc, g };
  }

  // #AUDIO botón de silencio (tecla M)
  alternarMute() {
    this.mudo = !this.mudo;
    this.maestro.gain.setTargetAtTime(this.mudo ? 0 : 1, this.ctx.currentTime, 0.04);
    return this.mudo;
  }
}
