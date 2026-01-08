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

    const aiResponse = response.data.choices[0].message.content.trim();
    
    // Parse response into sections
    const sections = parseResponseIntoSections(aiResponse, prompt);
    
    res.json({ 
      answer: aiResponse,
      sections: sections 
    });
  } catch (error) {
    res.status(500).json({ error: "AI request failed" });
  }
});

// Helper function to parse response into sections
function parseResponseIntoSections(response, prompt) {
  const sections = [];
  
  // Remove control characters
  let cleanResponse = response.replace(/\[\/?s\]/g, "").trim();
  
  // Try to detect sections by common patterns
  const patterns = [
    // Numbered lists (1. 2. 3.)
    /(\d+\.\s+[^\n]+(?:\n(?!\d+\.)[^\n]+)*)/g,
    // Bullet points (- or •)
    /([-•]\s+[^\n]+(?:\n(?![-•])[^\n]+)*)/g,
    // Paragraphs separated by double newlines
    /([^\n]+(?:\n[^\n]+)*)/g,
  ];
  
  // Try numbered sections first
  let matches = cleanResponse.match(/(\d+\.\s+[^\n]+(?:\n(?!\d+\.)[^\n]+)*)/g);
  
  if (matches && matches.length > 1) {
    matches.forEach((match, index) => {
      const content = match.replace(/^\d+\.\s*/, "").trim();
      if (content.length > 10) {
        sections.push({
          type: "explanation",
          label: `Section ${index + 1}`,
          content: content,
        });
      }
    });
  } else {
    // Try bullet points
    matches = cleanResponse.match(/([-•]\s+[^\n]+(?:\n(?![-•])[^\n]+)*)/g);
    
    if (matches && matches.length > 1) {
      matches.forEach((match, index) => {
        const content = match.replace(/^[-•]\s*/, "").trim();
        if (content.length > 10) {
          sections.push({
            type: "explanation",
            label: `Point ${index + 1}`,
            content: content,
          });
        }
      });
    } else {
      // Split by paragraphs or sentences
      const paragraphs = cleanResponse.split(/\n\n+/).filter(p => p.trim().length > 20);
      
      if (paragraphs.length > 1) {
        paragraphs.forEach((para, index) => {
          sections.push({
            type: "explanation",
            label: `Part ${index + 1}`,
            content: para.trim(),
          });
        });
      } else {
        // Split long text into chunks
        const maxLength = 300;
        if (cleanResponse.length > maxLength) {
          const chunks = [];
          let currentChunk = "";
          const sentences = cleanResponse.match(/[^.!?]+[.!?]+/g) || [cleanResponse];
          
          sentences.forEach(sentence => {
            if ((currentChunk + sentence).length > maxLength && currentChunk) {
              chunks.push(currentChunk.trim());
              currentChunk = sentence;
            } else {
              currentChunk += sentence;
            }
          });
          if (currentChunk) chunks.push(currentChunk.trim());
          
          chunks.forEach((chunk, index) => {
            sections.push({
              type: "explanation",
              label: `Section ${index + 1}`,
              content: chunk,
            });
          });
        } else {
          // Single section
          sections.push({
            type: "explanation",
            label: "Response",
            content: cleanResponse,
          });
        }
      }
    }
  }
  
  // Detect code blocks
  const codeBlocks = cleanResponse.match(/```(\w+)?\n([\s\S]*?)```/g);
  if (codeBlocks) {
    codeBlocks.forEach((block, index) => {
      const match = block.match(/```(\w+)?\n([\s\S]*?)```/);
      if (match) {
        const lang = match[1] || "code";
        const code = match[2].trim();
        sections.push({
          type: lang === "html" ? "html" : lang === "css" ? "css" : "code",
          label: `${lang ? lang.toUpperCase() : "Code"} Block ${index + 1}`,
          content: code,
        });
      }
    });
  }
  
  // If no sections created, create at least one
  if (sections.length === 0) {
    sections.push({
      type: "explanation",
      label: "Response",
      content: cleanResponse,
    });
  }
  
  return sections.slice(0, 8); // Limit to 8 sections max
}

// Save to DB
router.post("/save", async (req, res) => {
  const { prompt, response } = req.body;

  const data = await Prompt.create({ prompt, response });
  res.json(data);
});

export default router;
