# 🌱 Crop Doctor
### AI-powered crop disease detection for offline farmers
**Kaggle Hackathon · Climate & Resilience Track**

---

## The Problem

Over 500 million smallholder farmers worldwide lose 20–40% of their crops to disease every year. Most of them:
- Have no internet in the field
- Cannot afford agronomists
- Work in languages that most tools ignore

Crop Doctor puts a plant pathologist in their pocket — even without a signal.

---

## What It Does

1. **Take a photo** of a diseased crop
2. **Select your language** (English, Hindi, Marathi, Swahili, Spanish)
3. **Get a diagnosis** — disease name, severity, treatment steps, prevention tips

Outputs are written for a farmer with no agronomy training, in their language.

---

## Demo

> [Link to demo video — under 3 minutes]

**Test photos:** [PlantVillage dataset](https://www.kaggle.com/datasets/emmarex/plantdisease)

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Farmer's Phone (PWA — installable, caches app shell)   │
│                                                         │
│  ┌─────────────┐   image + language   ┌─────────────┐  │
│  │  React UI   │ ──────────────────▶  │  Express    │  │
│  │  (Vite PWA) │ ◀──────────────────  │  Backend    │  │
│  └─────────────┘   structured JSON    └──────┬──────┘  │
└────────────────────────────────────────────  │  ───────┘
                                               │
                            ┌──────────────────┼──────────────────┐
                            │                  │                  │
                   ┌────────▼──────┐  ┌────────▼──────┐  ┌───────▼──────┐
                   │  Google AI    │  │  Ollama        │  │  Anthropic   │
                   │  Studio       │  │  (localhost)   │  │  Claude      │
                   │  Gemma 4 26B  │  │  gemma3:4b     │  │  (fallback)  │
                   │  (cloud demo) │  │  (offline)     │  │              │
                   └───────────────┘  └───────────────┘  └──────────────┘
```

### Why this architecture?

The backend is a **single switchable provider** via environment variable:
- `AI_PROVIDER=google` → Google AI Studio (Gemma 4, cloud, fast, used in demo)
- `AI_PROVIDER=ollama` → Ollama local (Gemma 3 4B, truly offline, slower on CPU)
- `AI_PROVIDER=anthropic` → Anthropic Claude (fallback)

The **same app, same code, same UI** works in both modes. Switching is one line in `.env`.

---

## Offline Story

The app ships as a **Progressive Web App (PWA)**:
- App shell (HTML, CSS, JS) is cached on first load via Service Worker
- Works without internet after the first visit
- For **truly offline inference**, switch to Ollama mode (see setup below)

### True Offline Setup (Ollama)

```bash
# 1. Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# 2. Pull the model (do this while connected — 2.5GB)
ollama pull gemma3:4b

# 3. Switch provider in backend/.env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma3:4b

# 4. Start the backend — no internet needed from here
npm start
```

**Inference time:**
- GPU: ~3–8 seconds
- CPU (no GPU): ~30–90 seconds (acceptable for field use — farmer is not staring at a screen)

---

## Quick Start (Cloud / Demo Mode)

### Prerequisites
- Node.js 18+
- Google AI Studio API key (free): https://aistudio.google.com/app/apikey

### Setup

```bash
# Clone
git clone https://github.com/yourusername/crop-doctor
cd crop-doctor

# Install all dependencies
npm run install:all

# Configure backend
cd backend
cp .env.example .env
# Edit .env — add your GOOGLE_API_KEY

# Start both servers (two terminals)
# Terminal 1:
cd backend && npm run dev

# Terminal 2:
cd frontend && npm run dev

# Open http://localhost:5173
```

---

## API Reference

### `POST /analyze`

Accepts either multipart form upload or JSON base64.

**JSON body:**
```json
{
  "image": "data:image/jpeg;base64,/9j/...",
  "language": "hi"
}
```

**Response:**
```json
{
  "success": true,
  "provider": "google",
  "language": "Hindi",
  "result": {
    "disease": "अगेती झुलसा (Late Blight)",
    "crop": "टमाटर (Tomato)",
    "severity": "High",
    "confidence": "High",
    "treatment": [
      "प्रभावित पत्तियों को तुरंत हटाएं और नष्ट करें।",
      "मैंकोज़ेब फफूंदनाशक का 2.5 ग्राम प्रति लीटर पानी में छिड़काव करें।",
      "7 दिनों बाद दोबारा छिड़काव करें।"
    ],
    "prevention": [
      "बीज बोने से पहले बीज उपचार करें।",
      "फसल चक्र अपनाएं — एक ही खेत में टमाटर बार-बार न लगाएं।",
      "पत्तियों पर पानी न डालें, केवल जड़ में सिंचाई करें।"
    ],
    "notes": "अगेती झुलसा बरसात के मौसम में तेजी से फैलता है।"
  }
}
```

**Supported languages:** `en` `hi` `mr` `sw` `es`

### `GET /health`
Returns current provider and model.

---

## Tech Stack

| Layer     | Technology                                      |
|-----------|-------------------------------------------------|
| Frontend  | React 18 + Vite + PWA (vite-plugin-pwa)        |
| Backend   | Node.js + Express                               |
| AI Cloud  | Gemma 4 26B via Google AI Studio API           |
| AI Local  | Gemma 3 4B via Ollama (offline mode)           |
| Vision    | Multimodal image input — no separate CV model  |

---

## Why Gemma 4?

- **Open weights** — can be deployed locally, no vendor lock-in
- **Multilingual** — strong Hindi, Swahili, Spanish performance
- **Multimodal** — native image understanding, no separate CV pipeline needed
- **Free tier via Google AI Studio** — zero cost for development and demo
- **Ollama compatible** — same model, runs offline on farmer's local device

---

## Limitations & Honest Assessment

- **Not a medical device.** Output is agronomic guidance, not a certified diagnosis.
- **Accuracy varies** with image quality — blurry/dark photos reduce confidence.
- **Hallucination risk** — model may name the wrong disease confidently. Always verify with an agronomist for treatment decisions.
- **CPU inference is slow** — 30–90 seconds per image on CPU-only hardware.
- **Tested diseases:** Late Blight, Early Blight, Leaf Curl, Powdery Mildew, Nitrogen/Potassium deficiency, Rust, Mosaic virus. Coverage expands with model capability.

---

## Dataset for Testing

[PlantVillage Dataset on Kaggle](https://www.kaggle.com/datasets/emmarex/plantdisease) — 54,000+ labeled crop disease images across 38 classes.

---

## License

MIT — free to use, modify, and deploy.

---

*Built for the Kaggle Hackathon · Climate & Resilience Track · 2025*
