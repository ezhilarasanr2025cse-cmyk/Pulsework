import mongoose from "mongoose";

const wsUserMapSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Workspace",
    required: true,
  },
});

const WsUserMap = mongoose.model("WsUserMap", wsUserMapSchema, "wsUserMaps");

export default WsUserMap;
