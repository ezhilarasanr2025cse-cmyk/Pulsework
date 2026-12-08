import { expect, jest, test } from "@jest/globals";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "expected-test-secret";
const { default: requireAuth } = await import("../../src/middlewares/auth.js");

test("rejects a token signed with an unexpected secret", () => {
  const token = jwt.sign(
    { userId: "test-user", role: "member" },
    "unexpected-test-secret",
  );
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  const next = jest.fn();
  const consoleLog = jest.spyOn(console, "log").mockImplementation(() => {});

  try {
    requireAuth(req, res, next);
  } finally {
    consoleLog.mockRestore();
  }

  expect(res.status).toHaveBeenCalledWith(401);
  expect(res.json).toHaveBeenCalledWith({ message: "Invalid or expired token" });
  expect(next).not.toHaveBeenCalled();
});
