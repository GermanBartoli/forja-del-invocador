import { iconUrl } from './data.js';

const es = {
  reglas: '2 a 8 jugadores · 10 rondas · 20 s por receta',
  resumen:
    'Todos reciben los mismos componentes. Cada acierto suma un punto. Gana quien más recetas complete.',
  alias: 'Tu apodo',
  crear: 'Crear sala',
  codigo: 'Código de sala',
  entrar: 'Unirme',
  copiar: 'Copiar invitación',
  copiado: '¡Enlace copiado!',
  salir: 'Salir de la sala',
  empezar: 'Empezar partida',
  revancha: 'Jugar revancha',
  espera: 'Falta un jugador más para empezar.',
  listo: 'La sala está lista.',
  yo: 'Vos',
  conectar: 'Entrando a la sala…',
  reconectar: 'Reconectando…',
  enviado: 'Respuesta recibida',
  fuera: 'Sin conexión',
  empate: 'Empate',
  gana: 'Ganó',
  omitida: 'Se acabó el tiempo',
  inexistente: 'La sala no existe o ya cerró. Revisá el código.',
  caducada: 'La sala se cerró por inactividad.',
  repetido: 'Ese apodo ya está en uso.',
  enCurso: 'La partida ya empezó. Podés entrar cuando termine.',
  llena: 'La sala está llena.',
  otraPestana: 'La sesión se abrió en otra pestaña.',
  aliasInvalido: 'Usá hasta 18 letras, números, espacios, puntos o guiones.',
  invalido: 'No se pudo conectar. Revisá tu conexión e intentá de nuevo.',
  formato: 'El código tiene 8 letras o números.',
  alternativa: 'o entrá con un código',
  faltan: 'Esperando al anfitrión',
  sala: 'Sala',
  tabla: 'Marcador',
  volver: 'Volver al entrenamiento',
};
const en = {
  reglas: '2–8 players · 10 rounds · 20 s per recipe',
  resumen:
    'Everyone sees the same components. Each correct answer earns one point. Complete the most recipes to win.',
  alias: 'Nickname',
  crear: 'Create room',
  codigo: 'Room code',
  entrar: 'Join',
  copiar: 'Copy invite',
  copiado: 'Link copied!',
  salir: 'Leave room',
  empezar: 'Start game',
  revancha: 'Play again',
  espera: 'One more player needed to start.',
  listo: 'The room is ready.',
  yo: 'You',
  conectar: 'Joining room…',
  reconectar: 'Reconnecting…',
  enviado: 'Answer locked in',
  fuera: 'Offline',
  empate: 'Tie',
  gana: 'Winner',
  omitida: 'Time is up',
  inexistente: 'Room not found. Check the code.',
  caducada: 'Room closed due to inactivity.',
  repetido: 'That name is taken.',
  enCurso: 'Game in progress. Join after it ends.',
  llena: 'The room is full.',
  otraPestana: 'Session opened in a different tab.',
  aliasInvalido: 'Use up to 18 letters, numbers, spaces, dots or dashes.',
  invalido: 'Could not connect. Check your connection and try again.',
  formato: 'Enter the 8-character room code.',
  alternativa: 'or enter a room code',
  faltan: 'Waiting for the host',
  sala: 'Room',
  tabla: 'Scoreboard',
  volver: 'Back to training',
};

export function abrirDuelo(panel, codigo, idioma, t, escapar) {
  let texto = idioma === 'en_US' ? en : es;
  let socket, estado, reloj, reintento, error, aviso, fin;
  let nombre = '',
    clave = crypto.randomUUID(),
    intentos = 0;
  const buscar = (selector) => panel.querySelector(selector);
  const enviar = (mensaje) => socket.send(JSON.stringify(mensaje));
  const enlace = () => location.href.split('#')[0] + '#games/sala/' + codigo;

  function portada() {
    panel.innerHTML = `<section class="duelo portada-duelo">
      <div><a class="text-link" href="#games">← ${texto.volver}</a>
      <p class="eyebrow"><span class="line"></span>${t.multi}</p>
      <h1>${t.duelo}</h1><p class="reglas">${texto.reglas}</p><p class="intro">${texto.resumen}</p></div>
      <form class="mesa">
        <label>${texto.alias}<input name="apodo" value="${escapar(nombre)}" maxlength="18" required autocomplete="nickname"></label>
        <button class="button primary" value="crear">${texto.crear} ↗</button>
        <div class="separador">${texto.alternativa}</div>
        <label>${texto.codigo}<input name="codigo" value="${escapar(codigo)}" placeholder="XXXXXXXX" maxlength="8" autocomplete="off" spellcheck="false"></label>
        <button class="button" value="unir">${texto.entrar} →</button>
        <p class="failure" role="alert">${error ? texto[error] : ''}</p>
      </form></section>`;
    const formulario = buscar('form');
    formulario.onsubmit = (evento) => {
      evento.preventDefault();
      nombre = formulario.elements.apodo.value.trim();
      codigo =
        evento.submitter?.value === 'unir'
          ? formulario.elements.codigo.value.trim().toUpperCase()
          : '';
      if (!nombre || (evento.submitter?.value === 'unir' && !/^[A-HJ-NP-Z2-9]{8}$/.test(codigo))) {
        buscar('[role="alert"]').textContent = nombre ? texto.formato : texto.aliasInvalido;
        return;
      }
      intentos = 0;
      clave = crypto.randomUUID();
      conectar();
    };
    formulario.onkeydown = (evento) => {
      if (
        evento.key === 'Enter' &&
        evento.target.tagName === 'INPUT' &&
        formulario.elements.codigo.value
      ) {
        evento.preventDefault();
        buscar('[value="unir"]').click();
      }
    };
  }

  function conectar() {
    aviso = intentos ? 'reconectar' : 'conectar';
    panel.innerHTML = `<section class="duelo"><p role="status">${texto[aviso]}</p><a class="text-link" href="#games">${texto.salir}</a></section>`;
    const url = new URL('/api/salas/', location.href);
    // El prototipo privado de Riot corre en Node y las salas en Wrangler.
    if (url.origin === 'http://127.0.0.1:4173') url.port = '8787';
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.pathname += codigo || 'nueva';
    const canal = (socket = new WebSocket(url));
    canal.onopen = () => {
      if (canal === socket) enviar({ tipo: 'entrar', nombre, clave });
    };
    canal.onmessage = (evento) => {
      if (canal !== socket) return;
      const datos = JSON.parse(evento.data);
      if (datos.error) return fallar(datos.error);
      codigo = datos.codigo;
      intentos = 0;
      aviso = null;
      const soloMarcador =
        datos.fase === 'pregunta' &&
        estado?.fase === 'pregunta' &&
        estado.turno === datos.turno &&
        estado.eleccion === datos.eleccion &&
        buscar('.marcador');
      estado = datos;
      fin = performance.now() + datos.restante;
      if (soloMarcador) {
        soloMarcador.outerHTML = marcador();
        return;
      }
      if (location.href !== enlace()) history.replaceState(null, '', enlace());
      try {
        sessionStorage.setItem('forja.sala', JSON.stringify({ codigo, clave, nombre }));
      } catch {
        /* La sala sigue activa aunque el navegador impida guardar la sesión. */
      }
      pintar();
    };
    canal.onclose = () => {
      if (canal !== socket) return;
      clearInterval(reloj);
      if (!codigo || ++intentos > 5) return fallar('invalido');
      reintento = setTimeout(conectar, 400 * 2 ** intentos + Math.random() * 250);
      panel.innerHTML = `<section class="duelo" role="status">${texto.reconectar}</section>`;
    };
  }

  function cerrar() {
    clearInterval(reloj);
    clearTimeout(reintento);
    const anterior = socket;
    socket = null;
    anterior?.close();
  }

  function fallar(motivo) {
    cerrar();
    estado = aviso = null;
    error = motivo;
    portada();
  }

  function marcador() {
    const filas = estado.resultado || estado.jugadores;
    return `<aside class="mesa marcador"><h2>${texto.tabla}</h2>
      <ol>${filas
        .toSorted((a, b) => b.puntos - a.puntos)
        .map(
          (j) => `
        <li class="${j.nombre === estado.yo ? 'propio' : ''}">
          <span>${escapar(j.nombre)}${j.nombre === estado.yo ? ' · ' + texto.yo : ''}</span>
          ${j.conectado === false ? '<small>' + texto.fuera + '</small>' : j.respondio && estado.fase === 'pregunta' ? '<small>✓</small>' : ''}
          <b>${j.puntos}</b></li>`,
        )
        .join('')}</ol></aside>`;
  }

  function antesODespues() {
    const { anfitrion, yo, jugadores, resultado } = estado;
    const listo = jugadores.filter((j) => j.conectado).length >= 2;
    let titulo = t.duelo;
    if (resultado) {
      const maximo = Math.max(...resultado.map((j) => j.puntos));
      const ganadores = resultado.filter((j) => j.puntos === maximo);
      titulo =
        (ganadores.length > 1 ? texto.empate : texto.gana) +
        ' · ' +
        ganadores.map((j) => escapar(j.nombre)).join(', ');
    }
    return `<div class="previa">
      <p class="eyebrow">${resultado ? t.results : t.multi}</p><h1>${titulo}</h1>
      <p class="reglas">${texto.reglas}</p>
      ${resultado ? '<p>' + texto.sala + ' · ' + jugadores.map((j) => escapar(j.nombre)).join(', ') + '</p>' : ''}
      <div class="compartir"><strong>${codigo}</strong><button class="button" id="copiar">${texto.copiar}</button></div>
      <p class="muted" role="status">${!listo ? texto.espera : yo === anfitrion ? texto.listo : texto.faltan + ' · ' + escapar(anfitrion)}</p>
      ${yo === anfitrion ? `<button id="iniciar" class="button primary" ${listo ? '' : 'disabled'}>${resultado ? texto.revancha : texto.empezar} →</button>` : ''}
    </div>`;
  }

  function pregunta() {
    const { ronda, total, componentes, opciones, eleccion, correcta, version } = estado;
    const imagen = (o) => `<img width="54" height="54" alt="" src="${iconUrl(version, o.id)}">`;
    const nombreDe = (o) => escapar(o.nombres[idioma]);
    const mostrar = correcta != null;
    const mensaje = mostrar
      ? (eleccion === correcta ? t.correct : eleccion == null ? texto.omitida : t.wrong) +
        ' · ' +
        nombreDe(opciones[correcta])
      : eleccion != null
        ? texto.enviado
        : '';
    return `<div class="quiz-center">
      <div class="quiz-meta"><span>${t.round} ${ronda} / ${total}</span><strong id="tiempo"></strong></div>
      <progress max="${total}" value="${ronda}" aria-label="${t.round}"></progress>
      <h1>${t.buildWhat}</h1>
      <div class="recipe-challenge">${componentes.map((o) => `<div>${imagen(o)}<span>${nombreDe(o)}</span></div>`).join('<span class="plus">+</span>')}</div>
      <div class="answer-options">${opciones
        .map(
          (o, i) => `
        <button class="answer-option ${i === correcta ? 'correct' : i === eleccion ? (mostrar ? 'incorrect' : 'elegida') : ''}" value="${i}" ${mostrar || eleccion != null ? 'disabled' : ''}>
        ${imagen(o)}${nombreDe(o)}</button>`,
        )
        .join('')}</div>
      <p role="status" class="feedback ${mostrar && eleccion !== correcta ? 'failure' : 'success'}">${mensaje}</p>
    </div>`;
  }

  function pintar() {
    clearInterval(reloj);
    const jugando = ['pregunta', 'solucion'].includes(estado.fase);
    const foco = buscar('.answer-option:focus')?.value;
    panel.innerHTML = `<section class="duelo">
      <div class="barra-sala"><a class="text-link" href="#games">← ${texto.salir}</a>
      <span>${texto.sala} · ${codigo} / ${t.patch} ${estado.version}</span></div>
      <div class="tablero">${jugando ? pregunta() : antesODespues()}${marcador()}</div></section>`;
    if (!jugando) {
      const iniciar = buscar('#iniciar');
      if (iniciar) iniciar.onclick = () => enviar({ tipo: 'iniciar' });
      buscar('#copiar').onclick = async (evento) => {
        const boton = evento.currentTarget;
        try {
          await navigator.clipboard.writeText(enlace());
          boton.textContent = texto.copiado;
        } catch {
          window.prompt(texto.copiar, enlace());
        }
      };
      return;
    }
    const actualizar = () => {
      const restante = Math.max(0, Math.ceil((fin - performance.now()) / 1000));
      buscar('#tiempo').textContent = restante + ' s';
      if (!restante) panel.querySelectorAll('.answer-option').forEach((b) => (b.disabled = true));
    };
    actualizar();
    reloj = setInterval(actualizar, 200);
    for (const boton of panel.querySelectorAll('.answer-option')) {
      boton.onclick = () => {
        panel.querySelectorAll('.answer-option').forEach((b) => (b.disabled = true));
        enviar({ tipo: 'responder', turno: estado.turno, opcion: Number(boton.value) });
      };
      if (boton.value === foco) boton.focus({ preventScroll: true });
    }
  }

  try {
    const anterior = JSON.parse(sessionStorage.getItem('forja.sala'));
    if (codigo && anterior?.codigo === codigo) {
      clave = anterior.clave;
      nombre = anterior.nombre;
    }
  } catch {
    /* Si la sesión no se puede recuperar, se muestra la portada. */
  }
  if (nombre) conectar();
  else portada();
  return {
    cerrar,
    idioma(region, traducciones) {
      idioma = region;
      t = traducciones;
      texto = region === 'en_US' ? en : es;
      if (estado && socket?.readyState === WebSocket.OPEN) pintar();
      else if (!socket) {
        nombre = buscar('[name="apodo"]').value;
        codigo = buscar('[name="codigo"]').value;
        portada();
      }
    },
  };
}
