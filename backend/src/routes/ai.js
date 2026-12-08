import { Router } from "express";
import { analyzeContent } from "../../ai/gemini-test.js";
import Task from "../models/Task.js";
const router = Router();

router.post("/prompt", async (req, res) => {
  const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";

  if (!prompt) {
    return res.status(400).json({ message: "Enter a prompt to get a response." });
  }
  if (prompt.length > 4000) {
    return res.status(400).json({ message: "Prompts must be 4,000 characters or fewer." });
  }

  try {
    const response = await analyzeContent(prompt);
    return res.json({ response });
  } catch (error) {
    console.error("Custom prompt failed:", error.message);
    return res.status(500).json({ message: "Unable to generate a response right now." });
  }
});

router.post("/analyse/:id", async (req, res) => {
  const userId = req.user.userId;
  const taskId = req.params.id;
  try {
    const task = await Task.findOne({ _id: taskId, userId });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const description = task.description;

    if (!description || !description.trim()) {
      return res.status(400).json({ message: "Task description is required." });
    }
    const prompt = `Summarize the following task description. Task ID: ${taskId}\nDescription: ${description}`;
    const analysis = await analyzeContent(prompt);
    return res.json({ message: "Analysis completed", taskId, analysis });
  } catch (error) {
    console.error("AI analysis failed:", error.message);
    return res.status(500).json({ message: "Unable to analyse the contents." });
  }
});

export default router;
