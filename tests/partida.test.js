import test from 'node:test';
import assert from 'node:assert/strict';
import datos from '../public/data/items.json' with { type: 'json' };
import { catalog } from '../src/core.js';
import sitio from '../servidor/worker.js';
import { crearSala, entrar, desconectar, jugar, vista, avanzar } from '../servidor/partida.js';

const catalogo = { objetos: catalog(datos.data, 'es_AR'), nombres: {}, version: datos.version };
const iniciar = { tipo: 'iniciar' };
function preparar() {
  const sala = crearSala('ABCDEFGH', 0);
  entrar(sala, 'primera', 'Luna');
  entrar(sala, 'segunda', 'Sol');
  return sala;
}

test('Solo el anfitrión puede iniciar y hacen falta entre dos y ocho jugadores', () => {
  const sala = preparar();
  const [luna, sol] = sala.jugadores;
  assert.equal(jugar(sala, sol, iniciar, catalogo, 1), false);
  desconectar(sala, luna);
  assert.equal(jugar(sala, sol, iniciar, catalogo, 2), false);
  assert.equal(entrar(sala, 'otra', 'sol'), 'repetido');
  assert.equal(entrar(sala, 'otra', '<a>'), 'aliasInvalido');
  for (let i = 1; i < 8; i++) assert.equal(entrar(sala, String(i), 'A' + i), undefined);
  assert.equal(entrar(sala, 'extra', 'Extra'), 'llena');
  assert.equal(jugar(sala, sol, iniciar, catalogo, 3), true);
  assert.equal(entrar(sala, 'extra', 'Extra'), 'enCurso');
});

test('La respuesta es privada, válida una vez y se conserva al volver', () => {
  const sala = preparar();
  const [luna, sol] = sala.jugadores;
  jugar(sala, luna, iniciar, catalogo, 0);
  const respuesta = { tipo: 'responder', turno: sala.turno, opcion: sala.correcta };
  assert.equal(jugar(sala, luna, { ...respuesta, opcion: -1 }, catalogo, 1), false);
  assert.equal(jugar(sala, luna, respuesta, catalogo, 2), true);
  desconectar(sala, luna);
  entrar(sala, 'primera', 'Otra');
  assert.equal(vista(sala, luna, catalogo, 3).eleccion, respuesta.opcion);
  assert.equal(jugar(sala, luna, respuesta, catalogo, 4), false);
  const rival = vista(sala, sol, catalogo, 5);
  assert.equal(rival.correcta, undefined);
  assert.equal(rival.eleccion, null);
  assert.equal(rival.jugadores[0].puntos, 0);
  assert.equal(rival.jugadores[0].eleccion, undefined);
  assert.ok(!JSON.stringify(rival).includes('primera'));
  jugar(sala, sol, respuesta, catalogo, 20_000);
  assert.equal(sala.fase, 'solucion');
  assert.deepEqual([luna.puntos, sol.puntos], [1, 0]);
  avanzar(sala, catalogo, sala.hasta);
  assert.equal(jugar(sala, sol, respuesta, catalogo, sala.hasta - 1), false);
});

test('Diez recetas distintas, resultados compartidos, revancha y cierre por alarma', () => {
  const sala = preparar();
  const [luna, sol] = sala.jugadores;
  jugar(sala, luna, iniciar, catalogo, 0);
  for (let i = 0; i < 10; i++) {
    assert.equal(sala.fase, 'pregunta');
    assert.equal(sala.opciones.length, 4);
    for (const j of [luna, sol])
      jugar(
        sala,
        j,
        { tipo: 'responder', turno: sala.turno, opcion: sala.correcta },
        catalogo,
        sala.hasta - 1,
      );
    assert.equal(sala.fase, 'solucion');
    avanzar(sala, catalogo, sala.hasta);
  }
  assert.equal(new Set(sala.usados).size, 10);
  assert.equal(sala.fase, 'final');
  assert.deepEqual(
    sala.resultado.map((j) => j.puntos),
    [10, 10],
  );
  const copia = structuredClone(sala);
  avanzar(copia, catalogo, copia.hasta);
  assert.equal(copia.fase, 'cerrada');
  jugar(sala, luna, iniciar, catalogo, sala.hasta - 1);
  assert.deepEqual([luna.puntos, sol.puntos], [0, 0]);
  assert.equal(sala.usados.length, 1);
  const vacia = crearSala('ABCDEFGH', 0);
  avanzar(vacia, catalogo, vacia.hasta);
  assert.equal(vacia.fase, 'cerrada');
});

test('El Worker valida el origen y deriva el código al objeto de la sala', () => {
  const conectar = (Origin, Upgrade = 'websocket', destino = 'ABCDEFGH') =>
    sitio.fetch(
      new Request('https://forja-del-invocador.pages.dev/api/salas/' + destino, {
        headers: { Origin, Upgrade },
      }),
      {
        SALAS: {
          getByName: (codigo) => ({
            fetch: (solicitud) => {
              assert.equal(solicitud.headers.get('X-Codigo-Sala'), codigo);
              return codigo;
            },
          }),
        },
      },
    );
  assert.equal(conectar('https://ajeno.test').status, 403);
  assert.equal(conectar('https://germanbartoli.github.io', 'otro').status, 426);
  assert.equal(conectar('https://germanbartoli.github.io'), 'ABCDEFGH');
  assert.match(
    conectar('https://forja-del-invocador.pages.dev', 'websocket', 'nueva'),
    /^[A-HJ-NP-Z2-9]{8}$/,
  );
});
