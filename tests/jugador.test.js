import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet } from '../functions/api/player.js';
import { contexto, privadaJugador, historial } from '../servidor/riot.js';

let secuencia = 0;
function evento(consulta) {
  return {
    request: new Request('https://sitio.test/api/player?' + consulta, {
      headers: {
        'CF-Connecting-IP': '192.0.2.' + ++secuencia,
        Origin: 'https://germanbartoli.github.io',
      },
    }),
    env: { RIOT_PRODUCTION_API_KEY: 'prueba' },
  };
}
const consultar = (accion) => onRequestGet(evento('id=Ejemplo%23LAS&accion=' + accion));
const partida = {
  info: {
    queueId: 420,
    gameType: 'MATCHED_GAME',
    gameMode: 'CLASSIC',
    gameCreation: 10,
    gameDuration: 1200,
    gameVersion: '1.0',
    participants: [
      {
        puuid: 'uno',
        participantId: 1,
        teamId: 100,
        championName: 'Ahri',
        riotIdGameName: 'Ejemplo',
        riotIdTagline: 'LAS',
        item0: 3000,
        win: true,
        totalMinionsKilled: 60,
        neutralMinionsKilled: 2,
        perks: { styles: [{ selections: [{ perk: 34 }] }] },
      },
      { participantId: 2, teamId: 200, championName: 'Jinx' },
    ],
    teams: [{ teamId: 100, win: true, objectives: { tower: { kills: 4 } } }],
  },
};
function simular(t) {
  let fallo = '',
    estado = 500,
    privada = false;
  const red = t.mock.method(globalThis, 'fetch', async (url) => {
    if (fallo && url.includes(fallo))
      return new Response(null, { status: estado, headers: { 'Retry-After': '10' } });
    if (url.includes('by-riot-id'))
      return Response.json({ puuid: 'uno', gameName: 'Ejemplo', tagLine: 'LAS' });
    if (url.includes('/region/')) return Response.json({ region: 'LA2' });
    if (url.includes('/summoner/v4/'))
      return Response.json({ summonerLevel: 22, profileIconId: 2 });
    if (url.includes('/league/')) return Response.json([{ tier: 'GOLD', wins: 2 }]);
    if (url.includes('/by-champion/'))
      return Response.json({
        championLevel: 4,
        championPoints: 333,
        milestoneGrades: ['S'],
        nextSeasonMilestone: { requireGradeCounts: { A: 2 } },
      });
    if (url.includes('/champion-mastery/'))
      return Response.json([{ championId: 1, championLevel: 4, championPoints: 333 }]);
    if (url.includes('/ids?')) return Response.json(['LA2_1', 'LA2_2', 'LA2_3', 'LA2_4', 'LA2_5']);
    if (url.endsWith('/timeline'))
      return Response.json({
        info: {
          frames: [
            {
              timestamp: 60000,
              participantFrames: { 1: { totalGold: 800 }, 2: { totalGold: 650 } },
              events: [
                { type: 'ITEM_PURCHASED', participantId: 1, itemId: 3000 },
                { type: 'CHAMPION_KILL', killerId: 2, victimId: 1 },
                { type: 'IGNORADO' },
              ],
            },
          ],
        },
      });
    if (url.includes('/matches/')) {
      if (url.endsWith('_4')) return Response.json({ info: { gameType: 'CUSTOM_GAME' } });
      if (url.endsWith('_5')) return Response.json({ info: { ...partida.info, participants: [] } });
      return Response.json(partida);
    }
    if (url.includes('player-data'))
      return Response.json({
        totalPoints: { current: 7 },
        preferences: { challengeIds: [4] },
        challenges: [{ challengeId: 4, value: 2 }],
      });
    if (url.endsWith('/config'))
      return Response.json([
        { id: 4, localizedNames: { es_AR: { name: 'Logro' } } },
        { id: 5, localizedNames: { en_US: { name: 'Second' } } },
      ]);
    if (url.includes('active-games'))
      return Response.json({
        gameType: privada ? 'CUSTOM_GAME' : 'MATCHED_GAME',
        gameQueueConfigId: 420,
        participants: [{ teamId: 100, championId: 1, puuid: 'privado' }],
        bannedChampions: [{ championId: -1 }, { championId: 5 }],
      });
    throw Error('Ruta de prueba inesperada: ' + url);
  });
  return {
    red,
    fallar(ruta, codigo) {
      fallo = ruta;
      estado = codigo;
    },
    ocultar() {
      privada = true;
    },
  };
}

test('Perfil y filtros de historial conservan solo partidas públicas del jugador', async (t) => {
  const simulador = simular(t);
  const perfil = await (await consultar('perfil')).json();
  assert.equal(perfil.masteryScore, 4);
  assert.equal(perfil.ranks[0].tier, 'GOLD');
  assert.equal(perfil.matches[0].jugador.subditos, 62);
  assert.deepEqual(perfil.matches[0].jugador.runas, [34]);
  assert.equal(perfil.matches[0].equipos[0].victoria, true);
  assert.deepEqual(
    perfil.matches.map((p) => p.id),
    ['LA2_1', 'LA2_2', 'LA2_3'],
  );
  simulador.fallar('LA2_2', 404);
  const historial = await (await consultar('historial&cola=420&dias=7&inicio=5')).json();
  assert.equal(historial.siguiente, 10);
  assert.equal(historial.matches.length, 2);
  assert.match(historial.warnings[0], /incompleto/);
  assert.ok(
    simulador.red.mock.calls.some((c) =>
      /start=5&count=5&queue=420&startTime=\d+/.test(c.arguments[0]),
    ),
  );
  simulador.fallar('/matches/LA2_', 429);
  assert.equal((await consultar('historial')).status, 429);
  simulador.fallar('/ids?', 503);
  const parcial = await (await consultar('perfil')).json();
  assert.equal(parcial.siguiente, 0);
  assert.match(parcial.warnings[0], /historial/);
  simulador.fallar('/league/', 404);
  assert.equal((await consultar('perfil')).status, 502);
});
test('Cronología suma el oro por equipo y mantiene solo eventos de juego permitidos', async (t) => {
  simular(t);
  const datos = await (await consultar('cronologia&partida=LA2_1')).json();
  assert.deepEqual(datos.oro, [{ tiempo: 60000, equipos: { 100: 800, 200: 650 } }]);
  assert.deepEqual(
    datos.eventos.map((e) => e.tipo),
    ['ITEM_PURCHASED', 'CHAMPION_KILL'],
  );
  assert.equal(datos.eventos[0].objeto, 3000);
  assert.equal(datos.eventos[1].objetivo, 1);
  assert.equal((await consultar('cronologia&partida=LA2_4')).status, 404);
});
test('Región, maestría y desafíos admiten la falta de traducciones', async (t) => {
  const simulador = simular(t);
  assert.deepEqual(await (await consultar('region&region=oc1')).json(), { region: 'la2' });
  assert.match(simulador.red.mock.calls[1].arguments[0], /^https:\/\/asia\./);
  const maestria = await (await consultar('maestria&campeon=1')).json();
  assert.equal(maestria.nivel, 4);
  assert.deepEqual(maestria.notas, { A: 2 });
  const desafios = async () => (await (await consultar('desafios')).json()).desafios[0];
  assert.equal((await desafios()).nombre, 'Logro');
  simulador.fallar('/config', 404);
  assert.equal((await desafios()).nombre, '4');
});
test('La partida en vivo no revela identificadores ni partidas privadas', async (t) => {
  const simulador = simular(t);
  const vivo = await (await consultar('en-vivo')).json();
  assert.deepEqual(vivo.participantes, [{ equipo: 100, campeon: 1 }]);
  assert.deepEqual(vivo.bloqueos, [5]);
  simulador.ocultar();
  assert.equal(await (await consultar('en-vivo')).json(), null);
  simulador.fallar('active-games', 404);
  assert.equal(await (await consultar('en-vivo')).json(), null);
  simulador.fallar('active-games', 403);
  assert.equal((await consultar('en-vivo')).status, 502);
});
test('Rechaza parámetros y acciones inválidas sin exponer los detalles internos', async (t) => {
  simular(t);
  for (const accion of [
    'inexistente',
    'perfil&region=invalida',
    'cronologia&partida=KR_1',
    'historial&dias=6',
    'historial&inicio=-1',
    'maestria&campeon=-1',
  ]) {
    assert.equal((await consultar(accion)).status, 400, accion);
  }
  assert.equal((await onRequestGet(evento('id=mal'))).status, 400);
  await assert.rejects(privadaJugador(contexto(evento('id=A%23B')), 'inexistente'), {
    estado: 400,
  });
  const sinClave = evento('id=A%23B');
  sinClave.env = {};
  assert.equal((await onRequestGet(sinClave)).status, 503);
  const error = await consultar('maestria&campeon=0');
  assert.equal(error.headers.get('Access-Control-Allow-Origin'), 'https://germanbartoli.github.io');
  await assert.rejects(historial(contexto(evento('cola=abc')), 'uno'), { estado: 400 });
});
test('La caché evita repetir aciertos y ausencias y libera la cuota al vencer la ventana', async (t) => {
  const previa = globalThis.caches,
    cache = new Map();
  globalThis.caches = {
    default: {
      match: async (clave) => cache.get(clave)?.clone(),
      put: async (clave, r) => {
        cache.set(clave, r);
      },
    },
  };
  t.after(() => {
    if (previa) globalThis.caches = previa;
    else delete globalThis.caches;
  });
  const red = t.mock.method(globalThis, 'fetch', async (url) =>
    url.endsWith('ausente') ? new Response(null, { status: 404 }) : Response.json({ id: 9 }),
  );
  let ahora = Date.now() + 70000;
  t.mock.method(Date, 'now', () => ahora);
  const base = evento('region=oc1');
  const pendientes = [];
  const crear = () => contexto({ ...base, waitUntil: (p) => pendientes.push(p) });
  assert.deepEqual(await crear().identidad('ejemplo'), { id: 9 });
  await Promise.all(pendientes);
  assert.deepEqual(await crear().identidad('ejemplo'), { id: 9 });
  for (let i = 0; i < 2; i++) await assert.rejects(crear().local('/ausente'), { estado: 404 });
  assert.equal(red.mock.callCount(), 2);
  for (let i = 0; i < 18; i++) await crear().local('/nuevo' + i);
  await assert.rejects(crear().local('/extra'), { estado: 429 });
  ahora += 61000;
  assert.deepEqual(await crear().local('/extra'), { id: 9 });
});

test('La respuesta ante un fallo de red no incluye los detalles del proveedor', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw Error('Detalle privado');
  });
  const r = await consultar('perfil');
  assert.equal(r.status, 502);
  assert.doesNotMatch(await r.text(), /privado/);
});

test('El Worker entrega al entorno las escrituras de caché de la consulta', async (t) => {
  const { default: sitio } = await import('../servidor/worker.js');
  const anterior = globalThis.caches;
  const datos = new Map(),
    pendientes = [];
  globalThis.caches = {
    default: {
      match: async () => undefined,
      put: async (url, respuesta) => datos.set(url, respuesta),
    },
  };
  t.after(() => {
    if (anterior) globalThis.caches = anterior;
    else delete globalThis.caches;
  });
  simular(t);
  const { request, env } = evento('id=Prueba%23LAS&accion=region');
  const r = await sitio.fetch(request, env, { waitUntil: (promesa) => pendientes.push(promesa) });
  await Promise.all(pendientes);
  assert.equal(r.status, 200);
  assert.equal(pendientes.length, 2);
  assert.equal(datos.size, 2);
});
