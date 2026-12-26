import { onRequestGet as jugador } from "../functions/api/player.js";
import { onRequestGet as grieta } from "../functions/api/grieta.js";

function conectarSala(request, env, destino) {
  if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
    return new Response(null, { status: 426 });
  const url = new URL(request.url);
  const origen = request.headers.get('Origin');
  const local = ['localhost', '127.0.0.1'].includes(url.hostname) &&
    (origen === url.origin || origen === 'http://127.0.0.1:4173');
  if (!local && !['https://forja-del-invocador.pages.dev', 'https://germanbartoli.github.io'].includes(origen))
    return new Response(null, { status: 403 });
  const codigo = destino === 'nueva'
    ? Array.from(crypto.getRandomValues(new Uint8Array(8)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('')
    : destino;
  const solicitud = new Request(request);
  solicitud.headers.set('X-Codigo-Sala', codigo);
  return env.SALAS.getByName(codigo).fetch(solicitud);
}

export default {
  fetch(request, env, contexto) {
    const ruta = new URL(request.url).pathname;
    const sala = /^\/api\/salas\/(nueva|[A-HJ-NP-Z2-9]{8})$/.exec(ruta);
    if (sala) return conectarSala(request, env, sala[1]);
    const atender = ruta === "/api/player" ? jugador : ruta === "/api/grieta" ? grieta : null;
    if (!atender) return env.ASSETS.fetch(request);
    if (request.method !== "GET")
      return new Response(null, { status: 405, headers: { Allow: "GET" } });
    return atender({ request, env, waitUntil: tarea => contexto.waitUntil(tarea) });
  },
};
