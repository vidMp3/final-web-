import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import vertexShader from '../shaders/fotocopia.vert.glsl?raw';
import fragmentShader from '../shaders/fotocopia.frag.glsl?raw';

// ============================================================
// components/Post.js · #POSTPROCESO #SHADER
// Filtro de fotocopia sobre toda la escena. Se hace con EffectComposer:
//   RenderPass  dibuja la escena en una imagen
//   OutputPass  corrige el color
//   ShaderPass  aplica nuestro shader (shaders/fotocopia.frag.glsl)
// En computadoras lentas (#CALIDAD tier 0) no hay filtro.
// ============================================================
export class Post {
  constructor({ mundo, calidad }) {
    this.filtro = null;
    // en computadoras lentas no hay filtro
    if (!calidad.post) return;
    this.composer = new EffectComposer(mundo.renderer);
    this.composer.addPass(new RenderPass(mundo.escena, mundo.camara));
    this.composer.addPass(new OutputPass());
    // #SHADER aquí se conecta, con sus uniforms (valores que JavaScript le manda al shader)
    // tDiffuse = la imagen de la escena · uTiempo = grano animado · uGolpe = sacudida · uFotocopia = cuánto filtro
    this.filtro = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTiempo: { value: 0 }, uGolpe: { value: 0 }, uAturdido: { value: 0 }, uFotocopia: { value: 1 } },
      vertexShader, fragmentShader,
    });
    this.composer.addPass(this.filtro);
    mundo.post = this;
  }
  async cargar() {}
  // #ANIMACION aquí se anima el grano y se calma la sacudida
  actualizar(dt, t) {
    if (!this.filtro) return;
    const u = this.filtro.uniforms;
    u.uTiempo.value = t;
    u.uGolpe.value *= Math.exp(-5 * dt);
    u.uAturdido.value *= Math.exp(-1.1 * dt);   // #ATURDIR se pasa más lento que la sacudida
  }
  // #ACORDE sacude la imagen (al tocar el acorde y al entrar)
  golpear() { if (this.filtro) this.filtro.uniforms.uGolpe.value = 1; }
  // #ATURDIR visión borrosa y doble después del golpe del amp
  aturdir() { if (this.filtro) this.filtro.uniforms.uAturdido.value = 1; }
  render() { this.composer.render(); }
  redimensionar(w, h) { this.composer?.setSize(w, h); }
  liberar() { this.composer?.dispose(); }   // #MEMORIA
}
