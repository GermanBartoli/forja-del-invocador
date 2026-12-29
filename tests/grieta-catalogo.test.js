import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet } from '../functions/api/grieta.js';
import sitio from '../servidor/worker.js';
import { loadCatalog } from '../src/data.js';
const consultar = async (accion) =>
  onRequestGet({
    request: new Request('https://sitio.test/api/grieta?id=Prueba%23LAS&accion=' + accion, {
      headers: { 'CF-Connecting-IP': '198.51.100.1' },
    }),
    env: { RIOT_PRODUCTION_API_KEY: 'prueba' },
  });
const datos = async (accion) => {
  const r = await consultar(accion);
  assert.equal(r.status, 200, accion);
  return r.json();
};
test('Valida página y parámetros antes de usar la cuota', async (t) => {
  const red = t.mock.method(globalThis, 'fetch', async () => Response.json({ entries: [] }));
  for (const filtro of [
    'liga&pagina=-1',
    'torneo&torneo=3.5',
    'lideres-reto&nivel=GOLD',
    'distribucion&reto=x',
    'division&bloque=0',
  ])
    assert.equal((await consultar(filtro)).status, 400);
  assert.equal(red.mock.callCount(), 0);
});
test('Ordena las ligas y conserva un nombre de respaldo si no se puede resolver la cuenta', async (t) => {
  const grupo = [
    { puuid: 'ausente', leaguePoints: 4 },
    { puuid: 'uno', leaguePoints: 10 },
    { summonerName: 'Local', leaguePoints: 3 },
  ];
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith('ausente')) return new Response(null, { status: 404 });
    if (url.endsWith('uno')) return Response.json({ gameName: 'Invocador', tagLine: 'A' });
    if (url.includes('leagues/by-queue')) return Response.json({ entries: grupo });
    if (url.includes('leaderboards')) return Response.json([{ puuid: 'sin-cupo' }]);
    if (url.endsWith('sin-cupo')) return new Response(null, { status: 429 });
    assert.match(url, /league-exp.*page=2/);
    return Response.json(grupo);
  });
  const liga = await datos('liga');
  assert.deepEqual(
    liga.lista.map((x) => x.nombre),
    ['Invocador#A', 'Invocador', 'Local'],
  );
  assert.deepEqual(
    liga.lista.map((x) => x.puesto),
    [1, 2, 3],
  );
  assert.equal((await datos('division&indice=ampliado&bloque=2')).lista[1].lp, 10);
  assert.equal((await consultar('lideres-reto&reto=7')).status, 429);
});
test('Resumen, equipo y torneos toleran un equipo repetido y torneos ausentes', async (t) => {
  let estado = 404;
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.includes('by-riot-id'))
      return Response.json({ puuid: 'uno', gameName: 'Prueba', tagLine: 'LAS' });
    if (url.includes('/scores/')) return Response.json(19);
    if (url.includes('/top?')) return Response.json([{ championId: 1, championPoints: 20 }]);
    if (url.includes('/league/')) return Response.json([{ tier: 'GOLD', leaguePoints: 33 }]);
    if (url.includes('/players/')) return Response.json([{ teamId: 'grupo' }, { teamId: 'grupo' }]);
    if (url.includes('/teams/'))
      return Response.json({ name: 'Equipo', players: [{ position: 'TOP', role: 'CAPTAIN' }] });
    if (url.includes('/by-team/')) return new Response(null, { status: estado });
    return Response.json(url.endsWith('/7') ? { id: 7 } : [{ id: 7 }]);
  });
  const resumen = await datos('resumen');
  assert.equal(resumen.nombre, 'Prueba#LAS');
  assert.equal(resumen.top[0].puntos, 20);
  assert.equal(resumen.rangos[0].lp, 33);
  assert.deepEqual(await datos('equipo'), [
    { nombre: 'Equipo', jugadores: [{ posicion: 'TOP', rol: 'CAPTAIN' }] },
  ]);
  estado = 500;
  assert.equal((await consultar('equipo')).status, 502);
  assert.deepEqual(await datos('clash'), [{ id: 7 }]);
  assert.deepEqual(await datos('torneo&torneo=7'), { id: 7 });
});
test('Retos, umbrales y estado del servicio respetan idioma y límites', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith('platform-data'))
      return Response.json({
        incidents: [
          {
            titles: [
              { locale: 'en_US', content: 'Down' },
              { locale: 'es_AR', content: 'Pausa' },
            ],
          },
        ],
        maintenances: [
          { titles: [{ locale: 'en_US', content: 'Update' }] },
          { titles: [{ locale: 'fr_FR', content: 'Autre' }] },
        ],
      });
    if (url.endsWith('challenges/config'))
      return Response.json([
        { id: 7, localizedNames: { es_ES: { name: 'Reto', description: 'Meta' } } },
        { id: 8, localizedNames: { en_US: { name: 'Team' } } },
      ]);
    if (url.includes('leaderboards'))
      return Response.json(Array.from({ length: 6 }, (_, i) => ({ position: i + 1, value: 40 })));
    return Response.json({ dato: 7 });
  });
  assert.deepEqual(
    (await datos('retos')).map((r) => r.nombre),
    ['Reto', 'Team'],
  );
  assert.equal((await datos('lideres-reto&reto=7')).length, 5);
  for (const accion of ['percentiles', 'distribucion&reto=7', 'umbrales&reto=7'])
    assert.deepEqual(await datos(accion), { dato: 7 });
  assert.deepEqual(
    (await datos('estado')).map((r) => r.titulo),
    ['Pausa', 'Update', 'Autre'],
  );
});
test('Un catálogo de versiones mezcladas usa la copia local', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) =>
    Response.json(
      url.endsWith('versions.json')
        ? ['1.2.3']
        : url.startsWith('/')
          ? { version: 'local' }
          : { version: '1.2.2', data: {} },
    ),
  );
  assert.deepEqual(await loadCatalog(), { version: 'local', backup: true });
});
test('La sala local admite el origen de desarrollo y rechaza otro host', async () => {
  const abrir = (origen) =>
    sitio.fetch(
      new Request('http://localhost/api/salas/ABCDEFGH', {
        headers: { Upgrade: 'websocket', Origin: origen },
      }),
      { SALAS: { getByName: (codigo) => ({ fetch: () => new Response(codigo) }) } },
    );
  assert.equal((await abrir('https://ejemplo.test')).status, 403);
  assert.equal(await (await abrir('http://127.0.0.1:4173')).text(), 'ABCDEFGH');
});

test('Los iconos se sirven desde la misma versión del catálogo', async () => {
  const { iconUrl } = await import('../src/data.js');
  assert.equal(
    iconUrl('1.2.3', 123),
    'https://ddragon.leagueoflegends.com/cdn/1.2.3/img/item/123.png',
  );
});
