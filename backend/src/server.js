import express from "express";
import morgan from "morgan";
import http from "http";
import { Server } from "socket.io";
import taskRouter from "./routes/tasks.js";
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js";
import cors from "cors";
import mongoose from "mongoose";
import requireAuth from "./middlewares/auth.js";
import aiRouter from "./routes/ai.js";
import workspaceRouter from "./routes/workspace.js";
import socketAuth from "./sockets/socketAuth.js";
import workspaceHandler from "./sockets/workspaceHandler.js";
import logger from "./config/logger.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: true,
    methods: ["GET", "POST"],
  },
});

let mongoConnection;
const getMongoUrl = () => {
  if (process.env.MONGO_URL) return process.env.MONGO_URL;

  const { MONGO_HOST, MONGO_ROOT_USERNAME, MONGO_ROOT_PASSWORD } = process.env;
  if (!MONGO_HOST || !MONGO_ROOT_USERNAME || !MONGO_ROOT_PASSWORD) {
    throw new Error(
      "Set MONGO_URL or configure MONGO_HOST, MONGO_ROOT_USERNAME, and MONGO_ROOT_PASSWORD.",
    );
  }

  const databaseName = process.env.MONGO_DB_NAME || "pulseworksai";
  const username = encodeURIComponent(MONGO_ROOT_USERNAME);
  const password = encodeURIComponent(MONGO_ROOT_PASSWORD);
  const database = encodeURIComponent(databaseName);
  return `mongodb://${username}:${password}@${MONGO_HOST}:27017/${database}?authSource=admin`;
};

const connectToMongo = () => {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  let mongoUrl;
  try {
    mongoUrl = getMongoUrl();
  } catch (error) {
    return Promise.reject(error);
  }
  mongoConnection ??= mongoose.connect(mongoUrl).catch((error) => {
    mongoConnection = undefined;
    throw error;
  });
  return mongoConnection;
};

io.use(async (_socket, next) => {
  try {
    await connectToMongo();
    next();
  } catch (error) {
    next(error);
  }
});
io.use(socketAuth);
const workspaceSocketHandler = workspaceHandler(io);
app.set("workspaceHandler", workspaceSocketHandler);
const { joinRoom, leaveRoom, broadcastEvent } = workspaceSocketHandler;

io.on("connection", (socket) => {
  logger.info("A user connected", { socketId: socket.id });
  socket.join(`user${socket.user.userId}`);

  socket.on("workspace:join", async ({ workspaceId } = {}, acknowledge) => {
    try {
      await joinRoom(socket.user.userId, workspaceId);
      acknowledge?.({ ok: true });
    } catch (error) {
      logger.warn("Workspace room join failed", { error: error.message });
      acknowledge?.({ ok: false, message: error.message });
    }
  });

  socket.on("workspace:leave", async ({ workspaceId } = {}, acknowledge) => {
    try {
      await leaveRoom(socket.user.userId, workspaceId);
      acknowledge?.({ ok: true });
    } catch (error) {
      logger.warn("Workspace room leave failed", { error: error.message });
      acknowledge?.({ ok: false, message: error.message });
    }
  });

  socket.on(
    "workspace:broadcast",
    async ({ workspaceId, eventName, payload } = {}, acknowledge) => {
      try {
        await broadcastEvent(socket.user.userId, workspaceId, eventName, payload);
        acknowledge?.({ ok: true });
      } catch (error) {
        logger.warn("Workspace event broadcast failed", { error: error.message });
        acknowledge?.({ ok: false, message: error.message });
      }
    },
  );

  socket.on("send_message", (data) => {
    logger.info("Received socket message");
    socket.broadcast.emit("receive_message", {
      response: "Message received successfully",
      data,
    });
  });

  socket.on("disconnect", () => {
    logger.info("A user disconnected", { socketId: socket.id });
  });
});

app.use(express.json()); // Builtin middle to parse the JSON to JS objects to process the data
app.use(cors());

app.use(
  morgan("combined", {
    stream: {
      write: (message) => {
        logger.http(message.trim());
      },
    },
  }),
);

app.use(async (_req, res, next) => {
  try {
    await connectToMongo();
    next();
  } catch (error) {
    logger.error("MongoDB connection failed", { error: error.message });
    res.status(503).json({ message: "Database is unavailable." });
  }
});

app.get("/api/health", (req, res) => {
  res.json({
    application: "PulseWorks AI",
    status: "running",
  });
});

app.use("/api/tasks", requireAuth, taskRouter);
app.use("/api/users", userRouter);
app.use("/api/auth", authRouter);
app.use("/api/ai", requireAuth,aiRouter);
app.use("/api/workspace", requireAuth, workspaceRouter);

app.get("/", (req, res) => {
  res.json({
    Name: "Thaufiq",
  });
});

if (process.env.VERCEL !== "1") {
  connectToMongo()
    .then(() => {
      logger.info("MongoDB connected", { database: mongoose.connection.name });
      server.listen(Number(process.env.PORT) || 3000, () => {
        logger.info("API and Socket.IO server started", {
          url: `http://localhost:${Number(process.env.PORT) || 3000}`,
        });
      });
    })
    .catch((error) => {
      logger.error("Could not start the application", { error: error.message });
      process.exit(1);
    });
}

export default server;
