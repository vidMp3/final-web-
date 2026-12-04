import * as THREE from 'three';
import { PALETA } from '../config/paleta.js';

// ============================================================
// components/Cuarto.js · #TEXTURA #LUCES
// El cuarto: piso, muros de ladrillo, volantes pegados, foco que cuelga y luces.
// Las texturas se dibujan con canvas en el momento (no hay imágenes).
// ============================================================
export class Cuarto {
  constructor({ escena }) {
    this.grupo = new THREE.Group();
    escena.add(this.grupo);

    // #TEXTURA de ladrillos (dibujada con canvas, cada ladrillo con un tono al azar)
    const tabique = lienzo(512, (c) => {
      c.fillStyle = '#17130f'; c.fillRect(0, 0, 512, 512);
      for (let f = 0; f < 16; f++) for (let i = -1; i < 8; i++) {
        const l = 26 + Math.random() * 14;
        c.fillStyle = `rgb(${l * 2.3},${l * 1.5},${l * 1.2})`;
        c.fillRect(i * 70 + (f % 2) * 35 + 2, f * 32 + 2, 66, 28);
      }
    });
    tabique.wrapS = tabique.wrapT = THREE.RepeatWrapping;
    tabique.repeat.set(4, 2);
    const muro = new THREE.MeshStandardMaterial({ map: tabique, roughness: 0.95 });
    const piso = new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.65, metalness: 0.1 });
    // piso y tres muros (planos); el cuarto mide 16 x 16 y 7 de alto
    this.plano(16, 16, piso, [0, 0, 0], [-Math.PI / 2, 0, 0]);
    this.plano(16, 7, muro, [0, 3.5, -4], [0, 0, 0]);
    this.plano(16, 7, muro, [-7, 3.5, 4], [0, Math.PI / 2, 0]);
    this.plano(16, 7, muro, [7, 3.5, 4], [0, -Math.PI / 2, 0]);

    // #TEXTURA aquí se hacen los volantes pegados en el muro (texto dibujado en canvas)
    const frases = ['SÓTANO 96', 'SI CAE\nLEVÁNTALO', 'HAZLO TÚ', 'VIERNES\n9 PM', 'SIN\nESCENARIO'];
    frases.forEach((frase, i) => {
      const t = lienzo(256, (c) => {
        c.fillStyle = i % 2 ? '#e10600' : '#e9e2cf'; c.fillRect(0, 0, 256, 256);
        c.fillStyle = '#0f0e0c'; c.textAlign = 'center'; c.font = '900 52px "Big Shoulders Display", Impact, sans-serif';
        frase.split('\n').forEach((l, n, a) => c.fillText(l, 128, 140 + (n - (a.length - 1) / 2) * 58, 224));
        // manchitas de fotocopia
        // for (let p = 0; p < 900; p++) c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      });
      this.volantes ??= [];
      const v = this.plano(0.9, 0.9, new THREE.MeshStandardMaterial({ map: t, roughness: 1 }),
        [-4.2 + i * 2.1, 2.5 + (i % 2) * 0.7, -3.97], [0, 0, (i % 3 - 1) * 0.09]);
      this.volantes.push({ mesh: v, textura: t });
    });

    // #LUCES foco que cuelga del techo (PointLight amarilla + esfera que brilla)
    this.lampara = new THREE.Group();
    this.lampara.position.set(0, 5.2, -0.5);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    cable.position.y = -0.7;
    const bombilla = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12),
      new THREE.MeshStandardMaterial({ color: PALETA.foco, emissive: PALETA.foco, emissiveIntensity: 4 }));
    bombilla.position.y = -1.45;
    this.luz = new THREE.PointLight(PALETA.foco, 45, 20, 1.8);
    this.luz.position.y = -1.6;
    this.lampara.add(cable, bombilla, this.luz);
    // #LUCES roja del lado de la banda, una de frente y una de ambiente
    const roja = new THREE.PointLight(PALETA.rojo, 30, 15, 1.8);
    roja.position.set(-4.5, 2, -1);
    const frente = new THREE.DirectionalLight(PALETA.papel, 0.7);
    frente.position.set(3, 4, 6);
    this.grupo.add(this.lampara, roja, frente, new THREE.HemisphereLight(PALETA.gris, PALETA.negro, 0.6));
    this.golpe = 0;
  }

  // crea un plano y lo coloca
  plano(w, h, material, pos, rot) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    m.position.set(...pos); m.rotation.set(...rot);
    this.grupo.add(m);
    return m;
  }

  async cargar() {}

  // #ANIMACION #ACORDE aquí se anima el foco: se balancea y brilla más con el acorde
  actualizar(dt, t) {
    this.golpe *= Math.exp(-3 * dt);
    this.lampara.rotation.z = Math.sin(t * 1.7) * (0.05 + this.golpe * 0.2);
    this.luz.intensity = 45 + this.golpe * 40;
  }
  redimensionar() {}
  liberar() { liberarGrupo(this.grupo); }
}

// #TEXTURA convierte un dibujo de canvas en textura de three.js
function lienzo(n, dibujar) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  dibujar(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// #MEMORIA libera la memoria de un grupo (geometrías, materiales y texturas); lo usan todos los componentes
export function liberarGrupo(grupo) {
  grupo.traverse((o) => {
    o.geometry?.dispose();
    o.material?.map?.dispose();
    o.material?.dispose();
  });
  grupo.removeFromParent();
}
