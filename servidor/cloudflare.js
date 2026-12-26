import { DurableObject } from 'cloudflare:workers';
import catalogo from '../dist/data/duelo.json' with { type: 'json' };
import { crearSala, entrar, desconectar, jugar, vista, avanzar } from './partida.js';
export { default } from './worker.js';

function rechazar(socket, error) {
  socket.send(JSON.stringify({ error }));
  socket.close(4000, error);
}

export class Sala extends DurableObject {
  async fetch(request) {
    const [cliente, socket] = Object.values(new WebSocketPair());
    const codigo = request.headers.get('X-Codigo-Sala');
    const nueva = new URL(request.url).pathname === '/api/salas/nueva';
    const sala = this.ctx.storage.kv.get('sala');
    const cantidad = this.ctx.getWebSockets().length;
    this.ctx.acceptWebSocket(socket);
    if (nueva && !sala) {
      await this.guardar(crearSala(codigo, Date.now()));
    } else if (
      !sala ||
      nueva ||
      (sala.hasta <= Date.now() && ['espera', 'final'].includes(sala.fase))
    ) {
      rechazar(socket, 'inexistente');
    } else if (cantidad >= 12) rechazar(socket, 'llena');
    return new Response(null, { status: 101, webSocket: cliente });
  }

  async webSocketMessage(socket, texto) {
    if (typeof texto !== 'string' || texto.length > 512) return rechazar(socket, 'invalido');
    let mensaje;
    try {
      mensaje = JSON.parse(texto);
    } catch {
      return rechazar(socket, 'invalido');
    }
    if (!mensaje || typeof mensaje !== 'object') return rechazar(socket, 'invalido');
    const sala = this.ctx.storage.kv.get('sala');
    if (!sala) return rechazar(socket, 'inexistente');
    const clave = socket.deserializeAttachment();
    if (!clave) {
      if (
        mensaje.tipo !== 'entrar' ||
        typeof mensaje.clave !== 'string' ||
        !/^[0-9a-f-]{36}$/.test(mensaje.clave)
      )
        return rechazar(socket, 'invalido');
      const error = entrar(sala, mensaje.clave, mensaje.nombre);
      if (error) return rechazar(socket, error);
      for (const anterior of this.ctx.getWebSockets()) {
        if (anterior.deserializeAttachment() !== mensaje.clave) continue;
        anterior.serializeAttachment(null);
        rechazar(anterior, 'otraPestana');
      }
      socket.serializeAttachment(mensaje.clave);
    } else {
      const jugador = sala.jugadores.find((j) => j.clave === clave);
      if (!jugador || !jugar(sala, jugador, mensaje, catalogo, Date.now())) return;
    }
    await this.guardar(sala);
  }

  async webSocketClose(socket) {
    const clave = socket.deserializeAttachment();
    if (!clave) return;
    socket.serializeAttachment(null);
    const sala = this.ctx.storage.kv.get('sala');
    const jugador = sala?.jugadores.find((j) => j.clave === clave);
    if (!jugador) return;
    desconectar(sala, jugador);
    await this.guardar(sala);
  }

  webSocketError(socket) {
    return this.webSocketClose(socket);
  }

  async alarm() {
    const sala = this.ctx.storage.kv.get('sala');
    if (!sala) return;
    avanzar(sala, catalogo, Date.now());
    await this.guardar(sala);
  }

  async guardar(sala) {
    if (sala.fase === 'cerrada') {
      this.ctx.storage.kv.delete('sala');
      for (const socket of this.ctx.getWebSockets()) rechazar(socket, 'caducada');
      return;
    }
    this.ctx.storage.kv.put('sala', sala);
    const alarma = this.ctx.storage.setAlarm(sala.hasta);
    for (const socket of this.ctx.getWebSockets()) {
      const clave = socket.deserializeAttachment();
      const jugador = sala.jugadores.find((j) => j.clave === clave);
      if (jugador && socket.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify(vista(sala, jugador, catalogo, Date.now())));
    }
    await alarma;
  }
}
