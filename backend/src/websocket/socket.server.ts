import { Server } from "http";

import { WebSocket, WebSocketServer } from "ws";

import { setWebSocketServer } from "../services/status-bus.service";

export const attachWebsocketServer = (server: Server) => {
  const webSocketServer = new WebSocketServer({
    server,
    path: "/ws",
  });

  setWebSocketServer(webSocketServer);

  webSocketServer.on("connection", (socket: WebSocket) => {
    socket.send(
      JSON.stringify({
        type: "system.connected",
        payload: { connected: true },
      }),
    );
  });
};
