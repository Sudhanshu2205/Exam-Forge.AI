export const appConfig = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api",
  wsUrl: process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:5000/ws",
};
