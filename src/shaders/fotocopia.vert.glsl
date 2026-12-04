// ============================================================
// shaders/fotocopia.vert.glsl · #SHADER
// Vertex shader: corre por cada esquina del rectángulo que cubre la pantalla.
// Solo pasa las coordenadas (vUv, de 0 a 1) al fragment shader.
// ============================================================
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
