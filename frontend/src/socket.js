import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? window.location.origin;

export const createWorkspaceSocket = (token) =>
  io(SOCKET_URL, {
    autoConnect: false,
    auth: { token },
  });
