import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// ============================================================
// core/Cargador.js · #CARGA #MODELO3D
// Cuenta lo que ya cargó para mostrar el % de la pantalla de carga,
// y carga el modelo 3D (.glb) con GLTFLoader de three.js.
// ============================================================
export class Cargador {
  constructor(avisar) {
    this.avisar = avisar;
    this.total = 0;
    this.hechas = 0;
    this.gltf = new GLTFLoader();
  }

  // cada archivo que termina suma al porcentaje
  contar(promesa) {
    this.total++;
    return promesa.then((r) => { this.hechas++; this.avisar(this.hechas / this.total); return r; });
  }

  // #MODELO3D aquí se carga un modelo 3D (.glb); lo usa components/Banda.js
  modelo(url) {
    return this.contar(this.gltf.loadAsync(url));
  }

  // espera a que todo termine
  todo(promesas) {
    return Promise.all(promesas);
  }
}
