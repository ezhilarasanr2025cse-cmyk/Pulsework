import express from "express";
import http from "node:http";
import jwt from "jsonwebtoken";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";

process.env.JWT_SECRET ||= "task-test-secret";

const [{ default: tasksRouter }, { default: requireAuth }] = await Promise.all([
  import("../../src/routes/tasks.js"),
  import("../../src/middlewares/auth.js"),
]);

const app = express();
app.use(express.json());
app.use("/api/tasks", requireAuth, tasksRouter);

const server = http.createServer(app);
let baseUrl;

beforeAll(async () => {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", reject);
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  const closed = new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  server.closeAllConnections();
  await closed;
});

describe("Test Task based API calls/paths", () => {
  test("rejects a token signed with an unexpected secret", async () => {
    const token = jwt.sign(
      { userId: "test-user" },
      "unexpected-test-secret",
    );
    const consoleLog = jest.spyOn(console, "log").mockImplementation(() => {});

    try {
      const response = await fetch(`${baseUrl}/api/tasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: "Should be rejected" }),
      });

      expect(response.status).toBe(401);
      await expect(response.json()).resolves.toEqual({
        message: "Invalid or expired token",
      });
    } finally {
      consoleLog.mockRestore();
    }
  });
});
