import { onRequestGet as jugador } from "../functions/api/player.js";
import { onRequestGet as grieta } from "../functions/api/grieta.js";

export default {
  fetch(request, env, contexto) {
    const ruta = new URL(request.url).pathname;
    const atender = ruta === "/api/player" ? jugador : ruta === "/api/grieta" ? grieta : null;
    if (!atender) return env.ASSETS.fetch(request);
    if (request.method !== "GET")
      return new Response(null, { status: 405, headers: { Allow: "GET" } });
    return atender({ request, env, waitUntil: tarea => contexto.waitUntil(tarea) });
  },
};
