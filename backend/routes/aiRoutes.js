import express from "express";
import axios from "axios";
import Prompt from "../models/Prompt.js";

const router = express.Router();

// Ask AI
router.post("/ask-ai", async (req, res) => {
  const { prompt } = req.body;

  try {
    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "mistralai/mistral-7b-instruct:free",
        messages: [{ role: "user", content: prompt }],
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    res.json({ answer: response.data.choices[0].message.content });
  } catch (error) {
    res.status(500).json({ error: "AI request failed" });
  }
});

// Save to DB
router.post("/save", async (req, res) => {
  const { prompt, response } = req.body;

  const data = await Prompt.create({ prompt, response });
  res.json(data);
});

export default router;
