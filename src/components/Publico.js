import * as THREE from 'three';
import { PALETA } from '../config/paleta.js';
import { liberarGrupo } from './Cuarto.js';

// ============================================================
// components/Publico.js · #INSTANCIAS #LEVANTAR
// El público girando en el pit, y el que se cayó.
// INSTANCIAS: todas las personas son UNA sola figura (InstancedMesh) dibujada n veces,
// cada una con su propia posición y color. Es una sola llamada a la tarjeta de video
// en vez de n, por eso aguanta 80 personas. n sale de config/calidad.js.
// ============================================================
const CENTRO = new THREE.Vector3(0, 0, 2.2);

export class Publico {
  constructor({ escena, calidad }) {
    this.grupo = new THREE.Group();
    escena.add(this.grupo);
    const n = calidad.publico;
    const ropa = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    // #INSTANCIAS aquí se crean todas las personas (una sola figura repetida n veces)
    this.cuerpos = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.7, 4, 10), ropa, n);
    this.cabezas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 12, 10), ropa, n);
    const tonos = [0x24211c, 0x3a352c, 0x161512, 0x4a443a, 0x5c1a15];
    // aquí se le da a cada persona su color, lugar en el círculo y estatura
    this.gente = Array.from({ length: n }, (_, i) => {
      const c = new THREE.Color(tonos[i % tonos.length]);
      this.cuerpos.setColorAt(i, c); this.cabezas.setColorAt(i, c);
      return { angulo: (i / n) * Math.PI * 2 * 3, radio: 2.1 + (i % 3) * 0.75 + Math.random() * 0.35, fase: Math.random() * 7, alto: 0.85 + Math.random() * 0.25 };
    });
    this.cuerpos.frustumCulled = this.cabezas.frustumCulled = false;

    // #LEVANTAR aquí se crea el que se cayó (NO es instancia: es una figura aparte que se puede levantar)
    const suyo = new THREE.MeshStandardMaterial({ color: PALETA.papel, roughness: 0.8 });
    this.caido = new THREE.Group();
    const cuerpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.7, 4, 12), suyo);
    cuerpo.position.y = 0.55;
    const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), suyo);
    cabeza.position.y = 1.27;
    this.caido.add(cuerpo, cabeza);
    this.caido.position.set(0.55, 0.2, 2.6);
    this.subida = 0;     // 0 en el piso, 1 de pie
    this.energia = 0.35; // qué tan fuerte se mueve el pit
    this.giro = 0;
    this.ficha = new THREE.Object3D();
    this.grupo.add(this.cuerpos, this.cabezas, this.caido);
  }

  async cargar() {}

  // #INSTANCIAS #ANIMACION aquí se anima el pit: giran en círculo y brincan
  // ficha es un objeto vacío: se acomoda, se saca su matriz y se copia a la instancia i
  actualizar(dt, t) {
    this.giro += dt * this.energia * 0.8;
    const f = this.ficha;
    this.gente.forEach((p, i) => {
      const a = p.angulo + this.giro * (1 - (p.radio - 2.1) * 0.2);
      let x = CENTRO.x + Math.cos(a) * p.radio * 1.25;
      const z = CENTRO.z + Math.sin(a) * p.radio * 0.8;
      // se abre un hueco para ver el centro
      if (z > 3 && Math.abs(x) < 2.2) x = (x < 0 ? -1 : 1) * (2.2 + Math.abs(x) * 0.25);
      const salto = Math.abs(Math.sin(t * 5.8 + p.fase)) * 0.22 * this.energia;
      f.position.set(x, 0.55 * p.alto + salto, z);
      f.rotation.set(0, -a, Math.sin(t * 4 + p.fase) * 0.2 * this.energia);
      f.scale.setScalar(p.alto);
      f.updateMatrix(); this.cuerpos.setMatrixAt(i, f.matrix);
      f.position.y += 0.72 * p.alto;
      f.updateMatrix(); this.cabezas.setMatrixAt(i, f.matrix);
    });
    this.cuerpos.instanceMatrix.needsUpdate = this.cabezas.instanceMatrix.needsUpdate = true;
    // #LEVANTAR aquí se levanta el que se cayó (subida lo cambia views/Sotano.js)
    this.caido.rotation.z = (1 - this.subida) * -1.45;
    this.caido.position.y = 0.2 * (1 - this.subida);
  }
  redimensionar() {}
  liberar() { this.cuerpos.dispose(); this.cabezas.dispose(); liberarGrupo(this.grupo); }   // #MEMORIA
}
