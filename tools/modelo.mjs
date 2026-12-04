// ============================================================
// tools/modelo.mjs · #MODELO3D
// Genera public/models/amp.glb: un amplificador propio, sin logos.
// Se arma con figuras de three.js y se exporta con GLTFExporter.
// NO corre en la página: se corre una vez en la terminal con  node tools/modelo.mjs
// Los materiales tienen nombre (vinil, tela, metal...) para recolorearlos en components/Banda.js
// ============================================================
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { writeFileSync } from 'node:fs';

// truco: GLTFExporter necesita FileReader, que existe en el navegador pero no en Node
globalThis.FileReader = class {
  readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend(); }); }
};

const mat = (nombre, color, rough = 0.8, metal = 0) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  m.name = nombre;
  return m;
};
const vinil = mat('vinil', 0x151412), tela = mat('tela', 0x2b2822, 1), metal = mat('metal', 0xb8b2a4, 0.35, 0.9),
  cono = mat('cono', 0x0b0b0b, 0.9), foco = mat('foco', 0xd7261e, 0.4), cinta = mat('cinta', 0xd9d2bd, 0.9);
const amp = new THREE.Group(); amp.name = 'amplificador';
const pon = (geo, m, x, y, z, rx = 0, rz = 0) => {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); amp.add(o); return o;
};
const caja = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, r);
// gabinete
pon(caja(1.5, 1.5, 0.7, 0.06), vinil, 0, 0.75, 0);
pon(caja(1.34, 1.34, 0.04, 0.015), tela, 0, 0.75, 0.35);
for (const x of [-0.33, 0.33]) for (const y of [0.42, 1.08]) {
  pon(new THREE.TorusGeometry(0.27, 0.025, 8, 32), cono, x, y, 0.38);
  pon(new THREE.ConeGeometry(0.25, 0.08, 32, 1, true), cono, x, y, 0.37, -Math.PI / 2);
  pon(new THREE.SphereGeometry(0.07, 16, 8), vinil, x, y, 0.37);
}
for (const x of [-0.7, 0.7]) for (const y of [0.05, 1.45]) pon(caja(0.14, 0.14, 0.74), metal, x, y, 0);
// cabezal
pon(caja(1.45, 0.52, 0.62, 0.05), vinil, 0, 1.78, 0);
pon(caja(1.32, 0.18, 0.03, 0.008), metal, 0, 1.7, 0.31);
for (let i = 0; i < 7; i++) pon(new THREE.CylinderGeometry(0.04, 0.045, 0.06, 16), cono, -0.45 + i * 0.13, 1.7, 0.35, Math.PI / 2);
pon(new THREE.SphereGeometry(0.03, 12, 8), foco, 0.56, 1.7, 0.34);
pon(new THREE.TorusGeometry(0.16, 0.025, 8, 24, Math.PI), vinil, 0, 2.04, 0);
// cinta gaffer
pon(caja(0.55, 0.11, 0.012, 0.004), cinta, -0.3, 1.9, 0.316, 0, 0.08);
pon(caja(0.34, 0.09, 0.012, 0.004), cinta, 0.45, 0.12, 0.378, 0, -0.35);

new GLTFExporter().parse(amp, (bin) => {
  writeFileSync('public/models/amp.glb', Buffer.from(bin));
  console.log('amp.glb', bin.byteLength);
}, console.error, { binary: true });
