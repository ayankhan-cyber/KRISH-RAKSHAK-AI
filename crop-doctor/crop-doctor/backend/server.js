require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const axios = require("axios");

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ──────────────────────────────────────────────────
app.use(cors({ origin: ["http://localhost:5173", "http://localhost:3000"] }));
app.use(express.json({ limit: "20mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are accepted"), false);
  },
});

// ─── System Prompt ───────────────────────────────────────────────
const buildSystemPrompt = (languageName) => `
You are an expert agricultural pathologist specializing in crop diseases in developing regions.
Analyze the crop image provided and identify any diseases, nutrient deficiencies, pest damage, or health issues.

Respond ONLY with a valid JSON object — no preamble, no markdown fences, no text outside the JSON:

{
  "disease": "Disease or condition name (e.g. 'Late Blight', 'Nitrogen Deficiency', 'Healthy Plant')",
  "crop": "Crop type identified (e.g. 'Tomato', 'Wheat', 'Maize', 'Unknown')",
  "severity": "None | Low | Medium | High | Critical",
  "confidence": "Low | Medium | High",
  "treatment": ["Specific actionable step 1", "Step 2", "Step 3"],
  "prevention": ["Practical prevention tip 1", "Tip 2", "Tip 3"],
  "notes": "One sentence of critical context for this farmer, or 'No additional notes'"
}

Rules:
- If no disease detected: set disease='Healthy Plant', severity='None', treatment=['Continue monitoring your crop weekly.']
- If image is not a plant/crop: set disease='Not a crop image', severity='None'
- ALL text fields (disease, treatment steps, prevention tips, notes) must be written in: ${languageName}
- Keep treatment and prevention steps short — one sentence each, written for a farmer with no agronomy training
`.trim();

// ─── Provider: Google AI Studio ──────────────────────────────────
async function analyzeWithGoogle(imageBase64, mimeType, languageName) {
  const model = process.env.GOOGLE_MODEL || "gemma-3-27b-it";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GOOGLE_API_KEY}`;

  const body = {
    system_instruction: { parts: [{ text: buildSystemPrompt(languageName) }] },
    contents: [{
      parts: [
        { inline_data: { mime_type: mimeType, data: imageBase64 } },
        { text: "Analyze this crop image for diseases or health issues." }
      ]
    }],
    generationConfig: { temperature: 0.1, maxOutputTokens: 1024 }
  };

  const res = await axios.post(url, body, { timeout: 60000 });
  const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return parseJSON(text);
}

// ─── Provider: Anthropic Claude ──────────────────────────────────
async function analyzeWithAnthropic(imageBase64, mimeType, languageName) {
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514";

  const res = await axios.post(
    "https://api.anthropic.com/v1/messages",
    {
      model,
      max_tokens: 1024,
      system: buildSystemPrompt(languageName),
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mimeType, data: imageBase64 } },
          { type: "text", text: "Analyze this crop image for diseases or health issues." }
        ]
      }]
    },
    {
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json"
      },
      timeout: 60000
    }
  );

  const text = res.data?.content?.[0]?.text || "";
  return parseJSON(text);
}

// ─── Provider: Ollama (Offline) ──────────────────────────────────
async function analyzeWithOllama(imageBase64, languageName) {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL || "gemma3:4b";

  const prompt = buildSystemPrompt(languageName) +
    "\n\nAnalyze this crop image for diseases or health issues. Respond only with JSON.";

  const res = await axios.post(
    `${baseUrl}/api/generate`,
    { model, prompt, images: [imageBase64], stream: false, options: { temperature: 0.1 } },
    { timeout: 120000 } // Ollama on CPU can be slow
  );

  const text = res.data?.response || "";
  return parseJSON(text);
}

// ─── JSON Parser (strips markdown fences if any) ─────────────────
function parseJSON(text) {
  const clean = text.replace(/```json\n?|```\n?/g, "").trim();
  // Find the JSON object even if there's extra text
  const match = clean.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("No valid JSON in AI response");
  return JSON.parse(match[0]);
}

// ─── /analyze Endpoint ───────────────────────────────────────────
app.post("/analyze", upload.single("image"), async (req, res) => {
  try {
    let imageBase64, mimeType;

    // Accept either multipart file upload or base64 JSON body
    if (req.file) {
      imageBase64 = req.file.buffer.toString("base64");
      mimeType = req.file.mimetype;
    } else if (req.body.image) {
      const match = req.body.image.match(/^data:(image\/[a-z+]+);base64,(.+)$/);
      if (!match) return res.status(400).json({ error: "Invalid image format" });
      mimeType = match[1];
      imageBase64 = match[2];
    } else {
      return res.status(400).json({ error: "No image provided" });
    }

    const languageCode = req.body.language || "en";
    const LANGUAGE_NAMES = {
      en: "English", hi: "Hindi", sw: "Swahili",
      es: "Spanish", mr: "Marathi", fr: "French", pt: "Portuguese"
    };
    const languageName = LANGUAGE_NAMES[languageCode] || "English";

    const provider = process.env.AI_PROVIDER || "google";
    console.log(`[analyze] provider=${provider} lang=${languageName} mime=${mimeType}`);

    let result;
    if (provider === "google")         result = await analyzeWithGoogle(imageBase64, mimeType, languageName);
    else if (provider === "anthropic") result = await analyzeWithAnthropic(imageBase64, mimeType, languageName);
    else if (provider === "ollama")    result = await analyzeWithOllama(imageBase64, languageName);
    else return res.status(400).json({ error: `Unknown provider: ${provider}` });

    return res.json({ success: true, result, provider, language: languageName });

  } catch (err) {
    console.error("[analyze] Error:", err.message);
    const status = err.response?.status || 500;
    return res.status(status).json({
      error: err.response?.data?.error?.message || err.message || "Analysis failed"
    });
  }
});

// ─── /health Endpoint ────────────────────────────────────────────
app.get("/health", (_, res) => {
  res.json({
    status: "ok",
    provider: process.env.AI_PROVIDER || "google",
    model: process.env.GOOGLE_MODEL || process.env.OLLAMA_MODEL || process.env.ANTHROPIC_MODEL
  });
});

app.listen(PORT, () => {
  console.log(`\n🌱 Crop Doctor API running on http://localhost:${PORT}`);
  console.log(`   Provider : ${process.env.AI_PROVIDER || "google"}`);
  console.log(`   Model    : ${process.env.GOOGLE_MODEL || process.env.OLLAMA_MODEL || "not set"}`);
  console.log(`   Endpoint : POST /analyze\n`);
});
