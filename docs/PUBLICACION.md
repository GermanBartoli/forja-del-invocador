# Publicación automática

Cada push a `main` ejecuta las verificaciones y publica el mismo commit en [Cloudflare Pages](https://forja-del-invocador.pages.dev/) y [GitHub Pages](https://germanbartoli.github.io/forja-del-invocador/). Los pull requests solo verifican y compilan.

Los secretos de Actions `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` autentican la publicación en el Worker y en el proyecto existente `forja-del-invocador`. GitHub Pages utiliza GitHub Actions como origen. No guardar tokens en el repositorio.

`scripts/preparar-github-pages.mjs` crea una copia en `dist-github/`, adapta las rutas a la subcarpeta y dirige las consultas API a Cloudflare. Las funciones y los secretos de producción pertenecen al Worker privado. Pages conserva el dominio mediante un enlace de servicio. Las etiquetas sociales usan imágenes públicas con URL absoluta.

## Salas de entrenamiento

`pnpm run build` genera el catálogo compacto que importa el Worker. Ejecutar después `npx --yes wrangler@4.177.0 dev --local --port 8787`. Probar `http://127.0.0.1:8787/#games/sala` en dos pestañas. Las salas usan el enlace `SALAS` con un Durable Object SQLite por código, conexiones WebSocket con hibernación y alarmas para cerrar cada ronda y eliminar la sala.

Para pruebas privadas de Riot, usar también `pnpm run dev` en `127.0.0.1:4173`. Este servidor usa `RIOT_API_KEY` en memoria y las salas del puerto 8787. Al renovar la clave de desarrollo de 24 horas, reiniciar el servidor Node con el nuevo valor. Rift Sanctum puede consultar esta misma instancia en modo compartido. Nunca publicar esa clave en Cloudflare.

## Comprobaciones

Verificar ambos trabajos de despliegue y sus URLs después del push. La miniatura puede tardar en renovarse por la caché de la aplicación donde se comparte.
