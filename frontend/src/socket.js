import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ??
  import.meta.env.VITE_API_URL ??
  "http://localhost:3000";

export const createWorkspaceSocket = (token) =>
  io(SOCKET_URL, {
    autoConnect: false,
    auth: { token },
  });
