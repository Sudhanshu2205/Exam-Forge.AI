declare module "ws" {
  import { Server } from "http";

  export class WebSocket {
    static OPEN: number;
    readyState: number;
    send(data: string): void;
  }

  export class WebSocketServer {
    clients: Set<WebSocket>;
    constructor(options: { server: Server; path?: string });
    on(event: "connection", listener: (socket: WebSocket) => void): void;
  }
}
