import * as THREE from 'three';
import { PALETA } from '../config/paleta.js';

// ============================================================
// core/Mundo.js · #ARRANQUE #RESPONSIVO
// Lo básico de three.js: renderer, escena y cámara.
// Lo demás (cuarto, banda, público) se agrega a this.escena desde components/.
// ============================================================
export class Mundo {
  constructor(calidad) {
    this.calidad = calidad;
    this.suscritos = [];
    this.post = null;
    // RENDERER: dibuja en el canvas (WebGL). Usa la #CALIDAD elegida
    this.renderer = new THREE.WebGLRenderer({ antialias: calidad.antialias, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(calidad.dpr);
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.domElement.className = 'mundo';
    document.body.prepend(this.renderer.domElement);
    // ESCENA con fondo negro y niebla (#COLORES); la niebla esconde las orillas del cuarto
    this.escena = new THREE.Scene();
    this.escena.background = new THREE.Color(PALETA.negro);
    this.escena.fog = new THREE.FogExp2(PALETA.negro, 0.04);
    // #CAMARA (ángulo de visión 50°, proporción, distancia mínima y máxima que dibuja)
    this.camara = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 80);
    // #RESPONSIVO aquí se ajusta todo cuando cambia el tamaño de la ventana
    // (renderer, proporción de la cámara, y avisa a los suscritos: filtro y carta)
    addEventListener('resize', () => {
      this.renderer.setSize(innerWidth, innerHeight);
      this.camara.aspect = innerWidth / innerHeight;
      this.camara.updateProjectionMatrix();
      for (const fn of this.suscritos) fn(innerWidth, innerHeight);
    });
  }

  // otros archivos se suscriben aquí para enterarse del resize
  alRedimensionar(fn) { this.suscritos.push(fn); }

  // aquí se dibuja un cuadro (con el filtro #POSTPROCESO si hay)
  render() {
    if (this.post) this.post.render();
    else this.renderer.render(this.escena, this.camara);
  }
}
