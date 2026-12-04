import * as THREE from 'three';
import { assets } from '../config/assets.js';
import { PALETA } from '../config/paleta.js';
import { liberarGrupo } from './Cuarto.js';

// ============================================================
// components/Banda.js · #MODELO3D #ACORDE
// La banda: dos amplificadores (modelo .glb), batería y micrófono.
// La batería y el micro se arman con figuras de three.js (cilindros y cápsulas).
// Todos los componentes tienen los mismos métodos:
//   cargar()  actualizar(dt, t)  redimensionar()  liberar()
// ============================================================
export class Banda {
  constructor({ escena }) {
    this.grupo = new THREE.Group();
    escena.add(this.grupo);
    this.amps = [];
    this.golpe = 0;
    this.encima = false;

    const metal = new THREE.MeshStandardMaterial({ color: PALETA.gris, metalness: 0.85, roughness: 0.35 });
    const casco = new THREE.MeshStandardMaterial({ color: PALETA.rojo, roughness: 0.4, metalness: 0.3 });
    const parche = new THREE.MeshStandardMaterial({ color: PALETA.papel, roughness: 0.8 });
    const pon = (geo, m, x, y, z, rx = 0, rz = 0) => {
      const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); this.grupo.add(o); return o;
    };
    // aquí se arma la batería (cilindro: material rojo a los lados, papel en los parches)
    const tambor = (r, h, x, y, z, rx) => pon(new THREE.CylinderGeometry(r, r, h, 28), [casco, parche, parche], x, y, z, rx);
    tambor(0.55, 0.5, 0, 0.56, -2.4, Math.PI / 2);   // bombo
    tambor(0.28, 0.3, -0.62, 1.02, -2.35, 0.3);      // toms
    tambor(0.28, 0.3, 0.55, 1.15, -2.5, 0.3);
    // platillos
    for (const [x, y] of [[-1.15, 1.55], [1.1, 1.65]]) {
      pon(new THREE.CylinderGeometry(0.42, 0.42, 0.015, 32), metal, x, y, -2.5, 0.18);
      pon(new THREE.CylinderGeometry(0.02, 0.02, y), metal, x, y / 2, -2.5);
    }
    // micrófono
    pon(new THREE.CylinderGeometry(0.018, 0.018, 1.6), metal, 0.35, 0.8, -0.6);
    pon(new THREE.CylinderGeometry(0.22, 0.25, 0.04, 24), metal, 0.35, 0.02, -0.6);
    pon(new THREE.CapsuleGeometry(0.065, 0.12, 6, 12), metal, 0.35, 1.66, -0.55, 1.1);
  }

  // #MODELO3D aquí se carga el amplificador (.glb, generado por tools/modelo.mjs)
  async cargar(cargador) {
    const { scene } = await cargador.modelo(assets.amp);
    // #COLORES aquí se cambian sus colores a los de la paleta (busca cada material por su nombre)
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      if (m.name === 'tela') m.color.set(0x4a4235);
      if (m.name === 'cinta') m.color.set(PALETA.papel);
      if (m.name === 'metal') { m.color.set(PALETA.gris); m.roughness = 0.28; }
      if (m.name === 'foco') { m.color.set(PALETA.rojo); m.emissive.set(PALETA.rojo); m.emissiveIntensity = 3; this.piloto = m; }
      if (m.name === 'vinil') { m.roughness = 0.55; this.vinil = m; }
    });
    // aquí se pone uno a cada lado: se clona el mismo modelo (se descarga una sola vez)
    for (const [x, giro, escala] of [[-2.4, 0.35, 1.1], [2.35, -0.4, 1]]) {
      const a = scene.clone();
      a.position.set(x, 0, -1.8); a.rotation.y = giro; a.scale.setScalar(escala);
      a.userData.escala = escala;
      this.amps.push(a);
      this.grupo.add(a);
    }
  }

  // #ACORDE #ANIMACION aquí se animan los amps: vibran con el acorde y se iluminan con el mouse encima
  // golpe va de 1 a 0 poco a poco (Math.exp = se apaga suave, igual con cualquier fps)
  // encima lo decide el #RAYCASTER en views/Sotano.js
  actualizar(dt, t) {
    this.golpe *= Math.exp(-4 * dt);
    for (const a of this.amps) a.scale.setScalar(a.userData.escala * (1 + this.golpe * 0.06 * Math.abs(Math.sin(t * 40))));
    if (this.piloto) this.piloto.emissiveIntensity = this.encima ? 9 : 3 + this.golpe * 6;
    this.vinil?.emissive.set(this.encima ? 0x3a0a06 : 0x000000);
  }
  redimensionar() {}
  liberar() { liberarGrupo(this.grupo); }   // #MEMORIA
}
