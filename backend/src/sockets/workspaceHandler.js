import WsUserMap from "../models/wsUserMap.js";

const userRoom = (userId) => `user${userId}`;
const workspaceRoom = (workspaceId) => `workspace${workspaceId}`;

const workspaceHandler = (io) => {
  if (!io) {
    throw new Error("Socket.IO server instance is required");
  }

  // Callers pass an ID taken from verified HTTP or socket authentication.
  const requireUserId = (userId) => {
    if (!userId) throw new Error("User is not authenticated");
    return userId;
  };

  const joinRoom = async (userId, workspaceId) => {
    requireUserId(userId);
    if (!workspaceId) throw new Error("Workspace ID is required");

    // findOne matches the two fields; findById only looks up MongoDB's _id.
    const isValid = await WsUserMap.findOne({ userId, workspaceId });
    if (!isValid) {
      throw new Error("User is not mapped to the workspace");
    }

    // Join every active socket belonging to this user, as in the board example.
    await io.in(userRoom(userId)).socketsJoin(workspaceRoom(workspaceId));
  };

  const leaveRoom = async (userId, workspaceId) => {
    requireUserId(userId);
    if (!workspaceId) throw new Error("Workspace ID is required");

    // Leaving a live socket room should not remove workspace membership.
    await io.in(userRoom(userId)).socketsLeave(workspaceRoom(workspaceId));
  };

  const broadcastEvent = async (userId, workspaceId, eventType, metadata) => {
    requireUserId(userId);
    if (!workspaceId) throw new Error("Workspace ID is required");
    if (typeof eventType !== "string" || !eventType.trim()) {
      throw new Error("Event name is required");
    }

    const isValid = await WsUserMap.findOne({ userId, workspaceId });
    if (!isValid) {
      throw new Error("User is not mapped to the workspace");
    }

    io.to(workspaceRoom(workspaceId)).emit(eventType, metadata);
  };

  return { joinRoom, leaveRoom, broadcastEvent };
};

export default workspaceHandler;
