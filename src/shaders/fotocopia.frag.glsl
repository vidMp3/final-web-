// ============================================================
// shaders/fotocopia.frag.glsl · #SHADER #POSTPROCESO
// Fragment shader: corre una vez por cada pixel de la pantalla, en la tarjeta de video.
// Convierte la escena a fotocopia de tres tintas: negro, rojo y papel.
// Pasos: registro corrido → brillo → grano → trama de puntos → tres colores → polvo y viñeta.
// Los uniforms se los manda components/Post.js.
// ============================================================
uniform sampler2D tDiffuse;  // la escena ya dibujada
uniform float uTiempo;       // segundos (anima el grano y el polvo)
uniform float uGolpe;        // sacudida al tocar el acorde
uniform float uAturdido;     // #ATURDIR visión borrosa y doble tras el golpe del amp
uniform float uFotocopia;    // cuánto filtro (1 = todo)
varying vec2 vUv;

// número "al azar" de 0 a 1 para cada punto (en GLSL no hay random)
float azar(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

// aquí se hace la trama de puntos, girada 45° como en la imprenta (más oscuro = punto más grande)
float trama(vec2 uv, float tono) {
  vec2 p = mat2(0.707, -0.707, 0.707, 0.707) * (gl_FragCoord.xy / 4.0);
  float r = length(fract(p) - 0.5);
  return step(r, sqrt(tono) * 0.62);
}

void main() {
  // aquí se corre el rojo, como impresión mal hecha (más con el #ACORDE)
  float temblor = (azar(vec2(floor(uTiempo * 12.0), vUv.y * 40.0)) - 0.5) * 0.004 * uGolpe;
  vec2 d = vec2(0.004 + uGolpe * 0.02 + temblor, 0.0);
  // #ATURDIR la imagen se ve doble y borrosa (varias copias corridas que se mecen)
  // #TRANCAZO al golpe la imagen brinca de lugar unos cuadros
  vec2 brinco = (vec2(azar(vec2(floor(uTiempo * 30.0), 1.0)), azar(vec2(floor(uTiempo * 30.0), 2.0))) - 0.5) * 0.05 * uGolpe * uGolpe;
  vec2 uv = clamp(vUv + brinco, 0.0, 1.0);
  float a = uAturdido * uAturdido;
  vec2 mareo = vec2(sin(uTiempo * 2.3), cos(uTiempo * 1.7)) * 0.018 * a;
  vec3 color = texture2D(tDiffuse, uv).rgb;
  if (a > 0.001) {
    color = color * 0.4
      + texture2D(tDiffuse, uv + mareo).rgb * 0.2
      + texture2D(tDiffuse, uv - mareo).rgb * 0.2
      + texture2D(tDiffuse, uv + mareo.yx * 1.7).rgb * 0.2;
  }
  // brillo de cada pixel (fórmula estándar de luminancia); luzR = brillo de la copia corrida
  float luz = dot(color, vec3(0.299, 0.587, 0.114));
  float luzR = dot(texture2D(tDiffuse, uv + d).rgb, vec3(0.299, 0.587, 0.114));
  // grano
  luz += (azar(vUv * 700.0 + fract(uTiempo)) - 0.5) * 0.12;

  // aquí se pinta en tres colores
  vec3 negro = vec3(0.03, 0.025, 0.02);
  vec3 rojo  = vec3(0.86, 0.02, 0.0);
  vec3 papel = vec3(0.93, 0.89, 0.80);
  float medio = trama(vUv, smoothstep(0.08, 0.32, luzR));
  vec3 copia = mix(negro, rojo, medio);                        // sombras: puntos rojos
  copia = mix(copia, papel, step(0.36, luz));                  // luces: papel
  copia = mix(copia, rojo, step(0.36, luz) * (1.0 - step(0.36, luzR)) * 0.9);   // orilla roja
  // uFotocopia = 1 en la carta y 0.7 adentro (lo anima #GSAP)
  color = mix(color * vec3(1.0, 0.55, 0.5), copia, uFotocopia);

  // #TRANCAZO destello del golpe: un cuadro rojo y luego negro, como cuando te pegan
  float flash = smoothstep(0.8, 1.0, uGolpe);
  color = mix(color, rojo, flash * 0.55);
  color *= 1.0 - smoothstep(0.55, 0.8, uGolpe) * (1.0 - flash) * 0.45;

  // aquí se agregan polvo y orillas oscuras (viñeta)
  float polvo = step(0.997, azar(floor(vUv * vec2(320.0, 180.0)) + floor(uTiempo * 8.0)));
  color = mix(color, negro, polvo);
  color *= smoothstep(0.85, 0.25 - 0.2 * a, length(vUv - 0.5));   // #ATURDIR el borde se cierra
  color = mix(color, papel, a * 0.18);                               // y todo se lava un poco
  gl_FragColor = vec4(color, 1.0);
}
