# Sótano 96

Carta interactiva de **hardcore punk**. Postal → Entrar → crónica de tu primera tocada, en la misma escena.

## Correr
```bash
npm install
npm run dev
```
`?gpu=0` a `?gpu=3` fuerza la calidad. `npm run build` genera `dist/`.

## Ficha
- **Historia:** un viernes de 1996 bajas a un sótano. La única regla del pit: si alguien cae, lo levantas. Hacerlo (o no) cambia el final.
- **Reconocible por:** tocadas sin escenario, volantes fotocopiados, ética de hazlo tú mismo, el pit.
- **Desafíos:** responsivo, post-proceso, GLSL e instancias.

## Sistema visual
Negro `#0f0e0c` · Papel `#e9e2cf` · Rojo `#e10600` · Foco `#f2b134` · Gris `#8d877a` (fotocopia, volantes y el foco del sótano).
Big Shoulders Stencil Display (títulos, con borde fotocopiado) · Big Shoulders Display (botones) · Special Elite (lectura) · IBM Plex Mono (detalle).

## Interacción
| Acción | Mouse | Teclado |
|---|---|---|
| Entrar | botón, o rueda hacia abajo sobre la carta (deslizar en touch) | Enter o ↓ |
| Recorrer la noche | rueda | flechas |
| Tocar el acorde | botón o clic en un amplificador | A |
| Levantar al que cayó | mantener el botón | mantener Espacio |
| Silencio | botón | M |
| Volver a la carta | botón, o seguir subiendo con la rueda desde el inicio de la crónica | Esc, o ↑ desde el inicio |
| Mirar alrededor | mover el mouse | |
| Explorar la escena sin texto (girar y acercar) | botón Explorar, arrastrar y rueda | E (Esc o E para volver al texto) |

## Storyboard
![Postal](storyboard/1-postal.png)
![Crónica](storyboard/2-landing.png)
![El pit](storyboard/3-pit.png)

(Son capturas de la versión final, no bocetos de la etapa 1.)

## Mapa del código
`main.js` arranque · `config/` assets, calidad, paleta · `core/` maquinaria · `views/Sotano.js` dirige · `components/` Cuarto, Banda, Publico, Post · `shaders/` filtro de fotocopia · `tools/modelo.mjs` genera el modelo 3D.

Cada archivo empieza con un encabezado que dice qué hace y qué etiquetas tiene. Para encontrar algo, busca la etiqueta en todo el proyecto (**Cmd+Shift+F** en VS Code), por ejemplo `#INSTANCIAS`.

| Etiqueta | Qué es | Dónde está lo principal |
|---|---|---|
| `#ARRANQUE` | El orden en que se arma todo | `main.js` |
| `#CARGA` | Pantalla de carga y el % | `core/Cargador.js`, `main.js` |
| `#CALIDAD` | Detectar la tarjeta de video y bajar la calidad si es lenta | `core/gpu.js`, `config/calidad.js` |
| `#MODELO3D` | El amplificador .glb: cómo se hizo y cómo se carga | `tools/modelo.mjs`, `components/Banda.js` |
| `#INSTANCIAS` | El público: una figura dibujada muchas veces | `components/Publico.js` |
| `#SHADER` | El filtro de fotocopia en GLSL | `shaders/`, `components/Post.js` |
| `#POSTPROCESO` | EffectComposer: el filtro sobre toda la imagen | `components/Post.js` |
| `#RESPONSIVO` | Resize, la carta que cabe en cualquier pantalla, celular | `core/Mundo.js`, `enmarcar()` en `views/Sotano.js`, `style.css` |
| `#CAMARA` | Posición de la cámara en la carta y en cada momento | `POSTAL` y `TOMAS` en `views/Sotano.js` |
| `#LUCES` | Foco, luz roja, frente y ambiente | `components/Cuarto.js` |
| `#TEXTURA` | Ladrillos y volantes dibujados con canvas | `components/Cuarto.js` |
| `#ANIMACION` | El loop de cada cuadro (dt) | `core/Reloj.js`, `actualizar()` de cada componente |
| `#GSAP` | Animación de entrada, regreso y textos | `views/Sotano.js` |
| `#SCROLL` | Entrar con la rueda, scroll-snap, saber en qué momento vas | `views/Sotano.js`, `style.css` |
| `#ESTADO` | En qué parte vas (carta, entrando, historia, saliendo) | `views/Sotano.js` |
| `#EVENTOS` `#TECLADO` | Clics, teclas, rueda y touch | `escuchar()` en `views/Sotano.js` |
| `#RAYCASTER` | Saber si el mouse está sobre un amplificador | `actualizar()` en `views/Sotano.js` |
| `#ACORDE` | Tocar el acorde: sonido, vibración y sacudida | `rasgar()` en `views/Sotano.js` |
| `#LEVANTAR` `#FINAL` | Mantener para levantarlo y el final que cambia | `views/Sotano.js`, `components/Publico.js` |
| `#EXPLORAR` | Girar la escena sin texto (OrbitControls) | `explorar()` en `views/Sotano.js` |
| `#AUDIO` | Música, efectos, filtro de la calle, silencio | `core/Audio.js` |
| `#COLORES` `#FUENTES` | Paleta y tipografías | `config/paleta.js`, `style.css` |
| `#CARTA` `#HISTORIA` `#COLLAGE` | Textos y estructura de la página | `index.html`, `style.css` |
| `#MEMORIA` | Liberar geometrías y texturas | `liberar()` de cada componente |
| `#ACCESIBILIDAD` | inert, aria, teclado, menos movimiento | `index.html`, `style.css` |
| `#PUBLICAR` | GitHub Pages | `vite.config.js`, `.github/workflows/deploy.yml` |

### Si el profe pregunta…
- **¿Dónde están las instancias?** → `#INSTANCIAS`: `InstancedMesh` en `Publico.js`. Hasta 80 personas en una sola llamada de dibujo; cada cuadro se calcula la matriz de cada una con `setMatrixAt`.
- **¿Dónde está el shader / GLSL?** → `#SHADER`: `fotocopia.frag.glsl`. JavaScript le manda `uniforms` desde `Post.js`.
- **¿Qué post-proceso usaste?** → `#POSTPROCESO`: EffectComposer con RenderPass, OutputPass y un ShaderPass propio.
- **¿Cómo es responsivo?** → `#RESPONSIVO`: el resize de `Mundo.js`, `enmarcar()` para la carta, la cámara que se aleja en pantallas angostas y el `@media` de `style.css`.
- **¿De dónde sale el modelo 3D?** → `#MODELO3D`: lo genera `tools/modelo.mjs` con GLTFExporter y se carga con GLTFLoader.
- **¿Cómo funciona que se cumpla en computadoras lentas?** → `#CALIDAD`: `gpu.js` lee la tarjeta de video y `calidad.js` baja resolución, público y filtro. Se prueba con `?gpu=0`.
- **¿Cómo sabes si el mouse toca el amplificador?** → `#RAYCASTER`.
- **¿Por qué todo se multiplica por dt?** → `#ANIMACION`: así se mueve igual a 30, 60 o 120 fps.

## Bitácora de IA
| Fecha | Qué consulté | Qué acepté | Qué descarté y por qué |
|---|---|---|---|
| 2 dic 2026 | Le pedí a Claude el proyecto completo de hardcore de los 90 a partir de la rúbrica | Primera versión: concepto, historia, código, modelo, audio y textos generados por la IA | (completar con tus decisiones y cambios) |
| 3 dic 2026 | Le pedí a Claude (Claude Code) integrar el proyecto al repo de GitHub y publicarlo en GitHub Pages | Mover `carta/` a la raíz; reducir el `.gitignore` y subir `package-lock.json`; borrar `public/textures/` (vacía); en `package.json` poner `author` y quitar `keywords` y `license`; workflow `.github/workflows/deploy.yml` (Node 20, `npm ci`, build, publicar `dist`) | Sin cambios de diseño, textos ni funcionamiento |
| 3 dic 2026 | Le pedí a Claude cambiar la música de fondo por un mp3 que elegí ("Contempt of Cop") | Reemplazar `tocada.m4a` por `tocada.mp3` y ajustar `config/assets.js`; actualizar CREDITOS.md | La música sintetizada por la IA |
| 3 dic 2026 | Le pedí a Claude cambiar el sonido del acorde del amplificador por los primeros 3 segundos de "Contempt of Cop" | Recortar el mp3 cuadro por cuadro, sin recodificar, y reemplazar `acorde.mp3` | El acorde sintetizado por la IA |
| 3 dic 2026 | Le pedí a Claude entrar a la carta con el scroll, como deslizándose hacia dentro, y que en la carta el mouse deje ver más del sótano | La rueda arrastra la misma línea de tiempo de GSAP de la entrada (si sueltas antes del 35 % regresa a la carta; después, termina sola); en la carta el mouse gira la cámara hacia los lados | — |
| 3 dic 2026 | Le dije a Claude que la canción chocaba con el acorde, que las letras de la carta no tenían carácter de hardcore y que quería un rojo más fuerte, como el del logo de Dead Kennedys; Claude armó una página de muestra con 5 estilos de letra y los dos rojos | Bajar la música de fondo mientras suena el acorde (ducking) y desvanecer el final del acorde; rojo `#e10600` en toda la página y la escena; títulos en Big Shoulders Stencil Display, inclinados, con sombra roja y borde fotocopiado | Letra gótica (Pirata One), plumón (Sedgwick Ave Display) y recorte de revista |
| 3 dic 2026 | Le dije a Claude que no se podía salir a la carta con el scroll | Hasta arriba de la crónica, seguir subiendo con la rueda (o arrastrar hacia abajo en touch) llama a la misma salida que Esc | — |
| 3 dic 2026 | Le pedí a Claude quitar el sonidito que suena al entrar a la carta | Quitar el efecto `entrar.mp3` (la llamada en `entrar()`, su entrada en `config/assets.js` y el archivo) | — |
| 3 dic 2026 | Le pregunté a Claude qué faltaba; me propuso varias cosas y elegí tres | La carga termina con el botón «Toca para entrar al sótano», que desbloquea el audio (así la música suena aunque entres con la rueda); pista «o baja ↓» bajo el botón Entrar; ↓ entra desde la carta y ↑ regresa desde el inicio de la crónica | El aviso de sonido dentro de la crónica (opción b) |
| 3 dic 2026 | Le dije a Claude que al bajar con scroll en la crónica se pasaba de la sección | CSS scroll-snap: el scroll se detiene al inicio de cada momento y un gesto no se salta ninguno (`scroll-snap-stop: always`) | — |
| 3 dic 2026 | Le pedí a Claude quitar «CARTA · HARDCORE» del marco y poner posters de hardcore en el fondo negro; luego le di 13 imágenes para un collage | Collage `#muro` con mis imágenes (reducidas a 640 px) en `public/posters/`, en blanco y negro con tinta roja; créditos en CREDITOS.md | Los flyers inventados hechos en CSS |
| 3 dic 2026 | Le pedí más contraste, más negro y rojo y menos brillo | Quitar el bloom; nuevo shader de fotocopia en tres tintas (negro, rojo y papel) con trama de puntos, registro corrido y polvo; grano animado sobre la página | Letras más agresivas: no me gustaron y regresé a las anteriores |
| 3 dic 2026 | Le pedí que la carta dijera HARDCORE, quitar la pantalla «Toca para entrar al sótano» y letras más grandes | Título HARDCORE; la carga se quita sola y el audio se desbloquea con el primer clic o tecla; tipografía más grande | — |
| 3 dic 2026 | Le dije que las tarjetas se veían infantiles y el texto cursi | Tarjetas sin caja de papel: texto monoespaciado con regla roja y títulos derechos; textos reescritos más secos | — |
| 3 dic 2026 | Le pedí comentar todo el código para poder explicarlo, y un modo para ver la escena sin texto | Comentarios en todos los archivos y este mapa del código; modo Explorar con OrbitControls (botón Explorar / tecla E) | — |
| 3 dic 2026 | Le dije a Claude que la bajada de la carta («Un sótano. Una banda. Tu primera tocada.») era cursi | Nueva bajada: «No hay escenario. Si alguien cae, lo levantas.», que adelanta la regla del pit | — |
| 3 dic 2026 | Le pedí a Claude ordenar los comentarios para encontrar cosas rápido si el profe pregunta | Encabezado en cada archivo; etiquetas buscables (`#INSTANCIAS`, `#SHADER`, `#RESPONSIVO`…) en cada parte importante; tabla de etiquetas y preguntas en este README. Solo comentarios, el código no cambió | — |
