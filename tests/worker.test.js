import test from "node:test";
import assert from "node:assert/strict";
import sitio from "../servidor/worker.js";

test("el Worker distingue las consultas públicas de los recursos", async () => {
  const env = { RIOT_API_KEY: "solo-local", ASSETS: { fetch: () => new Response("estático") } };
  const consultar = (ruta, method = "GET") => sitio.fetch(new Request("https://ejemplo.test" + ruta, { method }), env, {});
  assert.equal(await (await consultar("/")).text(), "estático");
  assert.equal((await consultar("/api/player", "POST")).status, 405);
  const respuesta = await consultar("/api/player?accion=disponibilidad");
  assert.equal((await respuesta.json()).disponible, false);
  assert.equal((await consultar("/api/grieta?accion=inexistente")).status, 400);
});
