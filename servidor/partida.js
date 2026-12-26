import { makeRound } from '../src/core.js';

const pausa = 3500;
const espera = 15 * 60_000;
const total = 10;

export function crearSala(codigo, ahora) {
  return { codigo, fase: 'espera', jugadores: [], usados: [], hasta: ahora + espera };
}

export function entrar(sala, clave, nombre) {
  let jugador = sala.jugadores.find((j) => j.clave === clave);
  if (!jugador) {
    if (sala.fase === 'pregunta' || sala.fase === 'solucion') return 'enCurso';
    if (sala.jugadores.length >= 8) return 'llena';
    if (typeof nombre !== 'string' || !/^[\p{L}\p{N} ._-]{1,18}$/u.test(nombre.trim()))
      return 'aliasInvalido';
    nombre = nombre.trim();
    if (sala.jugadores.some((j) => j.nombre.toLowerCase() === nombre.toLowerCase()))
      return 'repetido';
    jugador = { clave, nombre, puntos: 0 };
    sala.jugadores.push(jugador);
  }
  jugador.conectado = true;
}

export function desconectar(sala, jugador) {
  jugador.conectado = false;
  if (sala.fase === 'espera' || sala.fase === 'final')
    sala.jugadores = sala.jugadores.filter((j) => j.conectado);
}

function preguntar(sala, catalogo, ahora) {
  const { target, options } = makeRound(catalogo.objetos, 'recipe', sala.usados);
  sala.usados.push(target.id);
  sala.fase = 'pregunta';
  sala.hasta = ahora + 20_000;
  sala.turno = crypto.randomUUID();
  sala.componentes = target.from;
  sala.opciones = options.map((o) => o.id);
  sala.correcta = sala.opciones.indexOf(target.id);
  for (const j of sala.jugadores) j.eleccion = null;
}

function revelar(sala, ahora) {
  for (const j of sala.jugadores) {
    if (j.eleccion === sala.correcta) j.puntos++;
  }
  sala.fase = 'solucion';
  sala.hasta = ahora + pausa;
}

export function avanzar(sala, catalogo, ahora) {
  if (ahora < sala.hasta) return;
  if (sala.fase === 'pregunta') revelar(sala, ahora);
  else if (sala.fase === 'solucion') {
    if (sala.usados.length < total) preguntar(sala, catalogo, ahora);
    else {
      sala.fase = 'final';
      sala.resultado = sala.jugadores.map(({ nombre, puntos }) => ({ nombre, puntos }));
      sala.jugadores = sala.jugadores.filter((j) => j.conectado);
      sala.hasta = ahora + espera;
    }
  } else sala.fase = 'cerrada';
}

export function jugar(sala, jugador, mensaje, catalogo, ahora) {
  if (ahora >= sala.hasta) {
    avanzar(sala, catalogo, ahora);
    return true;
  }
  if (mensaje.tipo === 'iniciar' && ['espera', 'final'].includes(sala.fase)) {
    const activos = sala.jugadores.filter((j) => j.conectado);
    if (activos.length < 2 || activos[0] !== jugador) return false;
    sala.jugadores = activos;
    sala.usados = [];
    for (const j of activos) j.puntos = 0;
    preguntar(sala, catalogo, ahora);
    return true;
  }
  if (
    mensaje.tipo !== 'responder' ||
    sala.fase !== 'pregunta' ||
    mensaje.turno !== sala.turno ||
    jugador.eleccion !== null ||
    !Number.isInteger(mensaje.opcion) ||
    !sala.opciones[mensaje.opcion]
  )
    return false;
  jugador.eleccion = mensaje.opcion;
  if (sala.jugadores.every((j) => j.eleccion !== null || !j.conectado)) revelar(sala, ahora);
  return true;
}

// Cada jugador recibe solo su elección. Ni las claves ni las preguntas futuras viajan al cliente.
export function vista(sala, jugador, catalogo, ahora) {
  const { codigo, fase, hasta, turno, jugadores, usados } = sala;
  const anfitrion = jugadores.find((j) => j.conectado);
  const estado = {
    codigo,
    fase,
    total,
    ronda: usados.length,
    version: catalogo.version,
    yo: jugador.nombre,
    anfitrion: anfitrion?.nombre,
    jugadores: jugadores.map(({ nombre, puntos, conectado, eleccion }) => ({
      nombre,
      puntos,
      conectado,
      respondio: eleccion != null,
    })),
  };
  if (fase === 'final') estado.resultado = sala.resultado;
  if (fase === 'pregunta' || fase === 'solucion') {
    const ficha = (id) => ({ id, nombres: catalogo.nombres[id] });
    Object.assign(estado, {
      turno,
      restante: Math.max(0, hasta - ahora),
      eleccion: jugador.eleccion,
      componentes: sala.componentes.map(ficha),
      opciones: sala.opciones.map(ficha),
    });
    if (fase === 'solucion') estado.correcta = sala.correcta;
  }
  return estado;
}
