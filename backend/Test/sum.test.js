import sum from "../src/demo/sum.js";
import { expect, test } from "@jest/globals";

test("should add two numbers correctly", () => {
  expect(sum(2, 3)).toBe(5);
});
