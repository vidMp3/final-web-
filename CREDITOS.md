# Créditos

| Qué | Autor | Licencia | Liga |
|---|---|---|---|
| `core/gpu.js` y `core/Reloj.js` (copiados); estructura y partes de `Mundo`/`Cargador` | Andrew Alvarado, demo de clase S13 | Material del curso (el repo no declara licencia; la S14 permite copiar `core/`) | https://github.com/AndrewAlva/S13-La-Cueva |
| three.js 0.169 | three.js authors | MIT | https://github.com/mrdoob/three.js |
| GSAP | GreenSock / Webflow | Standard "no charge" license | https://gsap.com/standard-license |
| Vite | Evan You y colaboradores | MIT | https://github.com/vitejs/vite |
| Big Shoulders Display | The Big Shoulders Project Authors | SIL OFL 1.1 | https://fonts.google.com/specimen/Big+Shoulders+Display |
| Big Shoulders Stencil Display | The Big Shoulders Project Authors | SIL OFL 1.1 | https://fonts.google.com/specimen/Big+Shoulders+Stencil+Display |
| Special Elite | Astigmatic | Apache 2.0 | https://fonts.google.com/specimen/Special+Elite |
| IBM Plex Mono | IBM | SIL OFL 1.1 | https://fonts.google.com/specimen/IBM+Plex+Mono |
| Paquetes de fuentes | Fontsource | según cada fuente | https://fontsource.org |
| Música de fondo `public/audio/tocada.mp3` y acorde del amplificador `acorde.mp3` (primeros 3 s) de "Contempt of Cop" | Sunami | Derechos reservados del artista; sin licencia abierta | YouTube |
| Collage de fondo `public/posters/1–13.jpg`: flyers y fotos de Black Flag, Fugazi, Los Crudos, Knocked Loose, Sunami, Gulch, Public Enemy, Alienbody y fotos de shows | Sus respectivos autores, fotógrafos y bandas | Derechos reservados; usados como referencia en un proyecto escolar | Proporcionadas por el autor del proyecto |

## Generado con IA (Claude, de Anthropic)
- Código de `views/`, `components/`, `config/`, `shaders/`, estilos y textos.
- `public/models/amp.glb`: generado por `tools/modelo.mjs` (three.js GLTFExporter), no en Blender.
- Efectos de `public/audio/` (click, levantar, zumbido): sintetizados por `tools/audio.py`; sin samples de terceros. La música de fondo (`tocada.mp3`) y el acorde del amplificador (`acorde.mp3`, sus primeros 3 segundos) no son generados: ver la tabla de arriba.
- Texturas de tabique y volantes: dibujadas en canvas por `components/Cuarto.js`.
