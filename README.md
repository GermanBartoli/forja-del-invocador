<p align="center"><img src="public/favicon.svg" alt="Forja del Invocador" width="104" /></p>

<h1 align="center">Forja del Invocador</h1>

<p align="center"><strong>Aprendé los objetos de League of Legends, sus recetas y sus nombres oficiales en cuatro regiones.</strong></p>

<p align="center">
  <a href="https://github.com/GermanBartoli/forja-del-invocador/releases"><img src="https://img.shields.io/github/v/release/GermanBartoli/forja-del-invocador?label=versi%C3%B3n&amp;style=flat-square&amp;color=8c512f" alt="Última versión publicada" /></a>
  <img src="https://img.shields.io/badge/Tecnolog%C3%ADa-HTML%20%2B%20JavaScript-8c512f?style=flat-square" alt="Tecnología · HTML + JavaScript" />
  <img src="https://img.shields.io/badge/Proyecto-League%20of%20Legends-8c512f?style=flat-square" alt="Proyecto · League of Legends" />
  <img src="https://img.shields.io/badge/Funci%C3%B3n-Recetas%20de%20objetos-8c512f?style=flat-square" alt="Función · Recetas de objetos" />
  <img src="https://img.shields.io/badge/Funci%C3%B3n-Minijuegos-8c512f?style=flat-square" alt="Función · Minijuegos" />
  <a href="https://github.com/GermanBartoli/forja-del-invocador"><img src="https://img.shields.io/badge/GitHub-GermanBartoli-181717?logo=github" alt="Repositorio" /></a>
  <a href="https://github.com/GermanBartoli/forja-del-invocador/actions/workflows/publicar.yml"><img src="https://github.com/GermanBartoli/forja-del-invocador/actions/workflows/publicar.yml/badge.svg" alt="Verificaciones" /></a>
</p>

<p align="center">
  <a href="https://forja-del-invocador.pages.dev/">Abrir en Cloudflare</a> ·
  <a href="https://germanbartoli.github.io/forja-del-invocador/">Abrir en GitHub Pages</a> ·
  <a href="#primeros-pasos">Empezar</a> ·
  <a href="#mapa-del-repositorio">Mapa del repositorio</a> ·
  <a href="#autoría-de-esta-documentación">Autoría</a>
</p>

![Vista del proyecto: Forja del Invocador](docs/images/vista-actual.jpg)

*Captura de la página publicada, tomada el 9 de noviembre de 2026. Conservada sin redimensionar ni recomprimir.*

[Políticas de Riot aplicadas al proyecto](docs/POLITICAS_RIOT.md)

## Primeros pasos

1. Pulsá **Explorar objetos** para ir al arsenal y buscá por nombre o estadística.
2. Abrí una ficha para recorrer componentes, costos y mejoras; guardá tus favoritos en este navegador.
3. Entrá en Entrenamiento y elegí ícono, receta o nombre para jugar una partida de diez rondas.

## Multijugador

En [Duelo de recetas](https://forja-del-invocador.pages.dev/#games/sala) elegí un apodo, creá una sala y compartí el enlace o el código de ocho caracteres. Con 2 a 8 jugadores, el anfitrión puede iniciar la partida. Todos reciben los mismos componentes y tienen 20 segundos para elegir una respuesta. Cada acierto suma un punto. Después de diez rondas gana quien sume más puntos. Puede haber empate y revancha.

Usá un apodo sin datos personales. Cualquiera con el enlace puede entrar mientras la sala esté abierta. La misma pestaña permite recuperar la partida al recargar. El servidor descarta la sala después de 15 minutos en espera o en la pantalla final.

## Enlaces

- [Sitio publicado en Cloudflare Pages](https://forja-del-invocador.pages.dev/)
- [Repositorio en GitHub](https://github.com/GermanBartoli/forja-del-invocador)

Una armería para aprender los objetos de League of Legends, creada por Germán Bartoli con la colaboración de Codex.

## La Grieta

[Explorar La Grieta](https://forja-del-invocador.pages.dev/#grieta). Incluye perfiles por región, maestrías completas, desafíos, partidas con detalle y cronología, comparaciones, rotación gratuita, ligas y divisiones, Clash, partida activa y estado regional. El Atlas de runas, hechizos y colas y el perfil ficticio de ejemplo funcionan durante la revisión de Riot.

Las consultas a Riot se realizan desde el Worker con el secreto de producción exclusivo de Forja. Para el prototipo privado, `pnpm run build` y `pnpm run dev` sirven el sitio y las funciones en loopback con la variable de proceso `RIOT_API_KEY`. `node scripts/referencias-riot.mjs` actualiza los índices públicos desde las fuentes oficiales.

## Funciones disponibles

- Catálogo de objetos comprables de la Grieta del Invocador, con búsqueda simultánea en cuatro idiomas oficiales: español LAS (`es_AR`), LAN (`es_MX`), España (`es_ES`) e inglés (`en_US`).
- Filtros por estadísticas, categorías superpuestas, etapas y precio. Favoritos locales.
- Fichas con efectos, nombres regionales, costos, componentes repetidos y mejoras navegables.
- Tres minijuegos de diez rondas: reconocer el ícono, completar la receta y escribir el nombre. Aceptan los nombres oficiales de las cuatro regiones sin tildes ni puntuación.
- Progreso local, diseño adaptable y navegación por teclado.

## Desarrollo

`pnpm test` usa [Bun 1.5.0](https://bun.com/docs/installation) con aislamiento por archivo. Para ejecutar las mismas pruebas con Node.js, usá `pnpm run test:node`.

- `pnpm run lint` revisa el código y falla si hay errores o advertencias.
- `pnpm run fmt:check` revisa sin escribir los archivos JavaScript y TypeScript nuevos o modificados respecto de `HEAD`.
- `pnpm run fmt` aplica el formato a esos archivos completos con finales CRLF. Revisá el diff antes de agregarlos al commit.
- `pnpm run cobertura` ejecuta las pruebas y exige un 100 % de cobertura de líneas y funciones en los módulos medidos por Bun. Los archivos que las pruebas no cargan quedan fuera de ese porcentaje. Guarda el informe local en `coverage/lcov.info`.
- `pnpm run verificar` ejecuta en paralelo el análisis y las pruebas con cobertura.

En una copia nueva sin otros hooks, ejecutá `git config --local core.hooksPath .githooks` una vez. Antes de cada commit, Git revisa el código y el formato de los archivos preparados sin modificarlos. Si ya tenés hooks, integrá `.githooks/pre-commit` en el flujo existente.

GitHub Actions comprueba el formato de los archivos del envío o de la solicitud de cambios. En ejecuciones sin una referencia anterior, revisa el último commit.

Requiere Node.js 22 o superior. No requiere instalar dependencias de aplicación.

1. `pnpm run sync`: descarga una copia coherente de los cuatro catálogos del último parche disponible.
2. `pnpm test`: verifica datos, búsqueda, filtros y generación de rondas.
3. `pnpm run build`: genera `dist/`.
4. `pnpm run dev`: sirve `dist/` en `http://127.0.0.1:4173`.

## Estructura

- `src/core.js`: reglas puras de catálogo, búsqueda y juegos.
- `src/data.js`: carga de Riot y respaldo local.
- `src/i18n.js`: textos de interfaz y nombres regionales.
- `src/app.js`: navegación, catálogo, fichas, favoritos y juegos.
- `src/styles.css`, `src/theme.css`: diseño adaptable y paleta.
- `public/data/items.json`: respaldo oficial versionado.
- `scripts/`: sincronización, build y servidor local.
- `test/` y `tests/`: pruebas compatibles con Bun y Node.js.

## Actualización y alcance

Al abrir la app se consulta `versions.json` de Riot y se descarga el mismo parche para los cuatro idiomas. Si falla cualquier idioma, se usa la copia incluida y se avisa en la interfaz. La app no promete coincidir con un parche del cliente antes de que Riot lo publique en Data Dragon. Los íconos se sirven desde el CDN de Riot; no es una app sin conexión.

Los nombres son oficiales, no traducciones inventadas. LAS y LAN pueden tener nombres idénticos. No se incorpora todavía un diccionario de apodos comunitarios. Las etiquetas de tanque, AD, AP y demás describen estadísticas, no recomendaciones de builds. Se excluyen objetos exclusivos de campeones, otros mapas y objetos no comprables.

El catálogo filtra por mapa 11, disponibilidad de compra e IDs estándar inferiores a 10000; si hay variantes con el mismo nombre inglés, conserva la de menor ID. Este criterio evita duplicados de modos especiales en Data Dragon, pero la disponibilidad final sigue dependiendo de las reglas de Riot para cada cola. No es una reproducción exacta de la tienda dentro de una partida.

El progreso y los favoritos se guardan en el navegador, sin cuentas ni sincronización entre dispositivos. Las descripciones remotas se convierten en texto seguro, conservando saltos de línea. Las fichas siguen el contenido que publique Riot, incluyendo sus posibles limitaciones.

## Publicación

Sitio en Workers con Static Assets. Comando de build: `pnpm run build`. Directorio de salida: `dist`. Rama de producción: `main`.

Cada push a `main` ejecuta `.github/workflows/publicar.yml`: pruebas, build y despliegue en el proyecto existente `forja-del-invocador`. Los pull requests y las otras ramas solo validan. El token se guarda en el secreto de GitHub Actions `CLOUDFLARE_API_TOKEN`; nunca en los archivos del proyecto. Wrangler tiene una versión fija en el workflow y no agrega dependencias a la aplicación.

## Próximas extensiones

- Apodos comunitarios revisados y relacionados con el ID oficial.
- Desafío diario, repetición espaciada y modos adicionales.
- Nuevos mapas con catálogos y reglas independientes.

## Créditos

Datos e íconos: [Riot Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon). Forja del Invocador no está respaldado por Riot Games. League of Legends y sus recursos pertenecen a Riot Games.

## Mejoras de la versión 1.1.0

- Portada de pantalla completa con desplazamiento natural. El salto automático con la rueda se eliminó; usá «Explorar objetos» para ir directamente al arsenal.
- Cinco ilustraciones de objetos de 512 px incluidas localmente desde [League of Legends Wiki](https://wiki.leagueoflegends.com/en-us/Infinity_Edge). Los recursos pertenecen a Riot Games.
- Recetas con imagen y nombre del resultado; diez objetivos diferentes por partida.
- Rutas `#games/icon`, `#games/recipe` y `#games/word` para volver al entrenamiento con el navegador.
- Filtros persistentes y enlace al portfolio de Germán Bartoli.

## Mapa del repositorio

- [package.json](<package.json>)
- [index.html](<index.html>)
- [docs/PUBLICACION.md](<docs/PUBLICACION.md>)

## Autoría de esta documentación

Repositorio mantenido por [Germán Bartoli](https://github.com/GermanBartoli). Guía revisada y actualizada con **Codex**, coautor de esta actualización documental. Los autores, colaboradores, licencias y recursos de terceros conservan sus créditos originales.

Los commits de esta revisión incluyen `Co-authored-by: Codex <noreply@openai.com>`; esta atribución no modifica la autoría del historial anterior.

<!-- firma-german-bartoli -->
<p align="center">
  <a href="https://germanbartoli.pages.dev/">
    <img src="docs/autor/german-bartoli.webp" alt="German Bartoli — Developer" width="96" height="96" /><br />
    Hecho por Germán Bartoli · Ver portfolio
  </a>
</p>

## Guías y comunidad

[Guía de uso](GUIA_DE_USO.md) · [Preguntas frecuentes](PREGUNTAS_FRECUENTES.md) · [Cómo colaborar](CONTRIBUTING.md) · [Código de conducta](CODE_OF_CONDUCT.md)

## Publicación en Cloudflare

GitHub Actions publica el sitio en Workers con Static Assets. Pages conserva la dirección https://forja-del-invocador.pages.dev/ y reenvía el HTML y la API al Worker privado mediante un enlace de servicio. El paso de preparación copia los recursos públicos sin modificarlos y excluye esas rutas de la función de Pages para ahorrar cuota. No hay redirección ni un segundo dominio público.
