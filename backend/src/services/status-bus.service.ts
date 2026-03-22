import { WebSocket, WebSocketServer } from "ws";

import { AssignmentModel } from "../models/Assignment";

type BroadcastPayload = {
  assignmentId: string;
  status: string;
  message?: string;
};

let webSocketServer: WebSocketServer | null = null;

export const setWebSocketServer = (server: WebSocketServer) => {
  webSocketServer = server;
};

export const broadcastAssignmentStatus = async ({
  assignmentId,
  status,
  message,
}: BroadcastPayload) => {
  await AssignmentModel.findByIdAndUpdate(assignmentId, {
    status,
    ...(message ? { errorMessage: message } : {}),
  });

  if (!webSocketServer) {
    return;
  }

  const event = JSON.stringify({
    type: "assignment.status",
    payload: { assignmentId, status, message },
  });

  for (const client of webSocketServer.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(event);
    }
  }
};
