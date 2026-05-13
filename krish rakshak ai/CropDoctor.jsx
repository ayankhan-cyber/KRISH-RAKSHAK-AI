import { useState, useEffect, useRef } from "react";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिंदी" },
  { code: "mr", label: "मराठी" },
  { code: "sw", label: "Kiswahili" },
  { code: "es", label: "Español" },
];

const LANGUAGE_NAMES = {
  en: "English", hi: "Hindi", sw: "Swahili",
  es: "Spanish", mr: "Marathi",
};

const LOADING_MESSAGES = [
  "Reading your crop photo…",
  "Identifying disease patterns…",
  "Checking treatment database…",
  "Preparing your diagnosis…",
];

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
- ALL text fields must be written in: ${languageName}
- Keep treatment and prevention steps short — one sentence each, written for a farmer with no agronomy training
`.trim();

function parseJSON(text) {
  const clean = text.replace(/```json\n?|```\n?/g, "").trim();
  const match = clean.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("No valid JSON in AI response");
  return JSON.parse(match[0]);
}

// ─── LanguageSelector ─────────────────────────────────────────────
function LanguageSelector({ value, onChange }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <span style={{
        fontSize: 11, fontWeight: 600, color: "#6B6B64",
        textTransform: "uppercase", letterSpacing: "0.08em",
        marginBottom: 8, display: "block"
      }}>
        Language / भाषा / Lugha
      </span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 4 }}>
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            onClick={() => onChange(l.code)}
            aria-pressed={value === l.code}
            style={{
              padding: "8px 14px",
              borderRadius: 20,
              border: `1.5px solid ${value === l.code ? "#2D6A4F" : "#D4CFC5"}`,
              background: value === l.code ? "#2D6A4F" : "#fff",
              fontSize: 14, fontWeight: 500,
              color: value === l.code ? "#fff" : "#3D3D38",
              cursor: "pointer",
              transition: "all 0.15s",
              fontFamily: "inherit",
              whiteSpace: "nowrap",
            }}
          >
            {l.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── UploadZone ───────────────────────────────────────────────────
function UploadZone({ image, onImage, onClear }) {
  const fileRef = useRef();
  const camRef = useRef();
  const [drag, setDrag] = useState(false);

  const processFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => onImage(e.target.result, file.type);
    reader.readAsDataURL(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    processFile(e.dataTransfer.files[0]);
  };

  return (
    <>
      <input ref={fileRef} type="file" accept="image/*"
        style={{ display: "none" }} onChange={(e) => processFile(e.target.files[0])} />
      <input ref={camRef} type="file" accept="image/*" capture="environment"
        style={{ display: "none" }} onChange={(e) => processFile(e.target.files[0])} />

      {/* Drop zone */}
      <div
        onDrop={onDrop}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onClick={!image ? () => fileRef.current?.click() : undefined}
        role={!image ? "button" : undefined}
        tabIndex={!image ? 0 : undefined}
        aria-label={!image ? "Upload crop photo" : "Crop photo preview"}
        onKeyDown={!image ? (e) => e.key === "Enter" && fileRef.current?.click() : undefined}
        style={{
          border: `2px ${image ? "solid" : "dashed"} ${drag ? "#40916C" : "#D4CFC5"}`,
          borderRadius: 20,
          background: drag ? "#F0FAF3" : "#fff",
          minHeight: image ? "auto" : 200,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          cursor: image ? "default" : "pointer",
          transition: "border-color 0.15s, background 0.15s",
          marginBottom: 14,
          overflow: "hidden",
          position: "relative",
        }}
      >
        {image ? (
          <>
            <img src={image} alt="Uploaded crop"
              style={{ width: "100%", maxHeight: 300, objectFit: "cover", display: "block" }} />
            <button
              onClick={(e) => { e.stopPropagation(); onClear(); }}
              aria-label="Change image"
              style={{
                position: "absolute", top: 10, right: 10,
                background: "rgba(255,255,255,0.92)",
                border: "1px solid #D4CFC5", borderRadius: 8,
                padding: "5px 10px", fontSize: 13, fontWeight: 500,
                cursor: "pointer", color: "#3D3D38",
                backdropFilter: "blur(4px)", fontFamily: "inherit",
              }}
            >
              ✕ Change
            </button>
          </>
        ) : (
          <div style={{ textAlign: "center", padding: "2rem" }}>
            <span style={{ fontSize: 48, marginBottom: 12, display: "block" }} aria-hidden="true">🌿</span>
            <p style={{ fontSize: 17, fontWeight: 500, color: "#3D3D38", marginBottom: 4 }}>Upload crop photo</p>
            <p style={{ fontSize: 14, color: "#6B6B64" }}>Tap to browse · drag &amp; drop</p>
          </div>
        )}
      </div>

      {/* BUG FIX: "single" class applied when image IS present (only 1 button shown), not when absent */}
      <div style={{
        display: "grid",
        gridTemplateColumns: image ? "1fr" : "1fr 1fr",
        gap: 10, marginBottom: 16,
      }}>
        <button onClick={() => camRef.current?.click()} style={btnStyle}>
          <span style={{ fontSize: 18 }} aria-hidden="true">📷</span>
          Use camera
        </button>
        {!image && (
          <button onClick={() => fileRef.current?.click()} style={btnStyle}>
            <span style={{ fontSize: 18 }} aria-hidden="true">📁</span>
            Browse files
          </button>
        )}
      </div>
    </>
  );
}

// ─── LoadingState ─────────────────────────────────────────────────
function LoadingState({ step = 0 }) {
  return (
    <div role="status" aria-live="polite" style={{
      background: "#fff", border: "1px solid #D4CFC5",
      borderRadius: 16, padding: "32px 24px",
      textAlign: "center", boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
      marginTop: 8,
    }}>
      <div style={{ fontSize: 48 }} aria-hidden="true">🔬</div>
      <p style={{ fontSize: 16, fontWeight: 500, color: "#1A1A18", margin: "16px 0 6px" }}>
        {LOADING_MESSAGES[step % LOADING_MESSAGES.length]}
      </p>
      <p style={{ fontSize: 14, color: "#6B6B64" }}>This takes 5–15 seconds</p>
      <div aria-hidden="true" style={{
        height: 4, background: "#E8E3D9", borderRadius: 4,
        marginTop: 20, overflow: "hidden",
      }}>
        <div style={{
          height: "100%", background: "#40916C", borderRadius: 4,
          animation: "load 2.5s ease-in-out infinite",
        }} />
      </div>
    </div>
  );
}

// ─── ConfidenceDots ───────────────────────────────────────────────
function ConfidenceDots({ level }) {
  const filled = level === "High" ? 3 : level === "Medium" ? 2 : 1;
  return (
    <span aria-label={`${level} confidence`} style={{ display: "flex", gap: 4 }}>
      {[1, 2, 3].map((i) => (
        <span key={i} style={{
          width: 8, height: 8, borderRadius: "50%",
          background: i <= filled ? "#40916C" : "#E8E3D9",
        }} />
      ))}
    </span>
  );
}

// ─── Severity badge color map ─────────────────────────────────────
const SEV_STYLES = {
  None:     { background: "#D8F3DC", color: "#1B4332" },
  Low:      { background: "#EAF5E4", color: "#2E5E16" },
  Medium:   { background: "#FEF3C7", color: "#92400E" },
  High:     { background: "#FDECE8", color: "#922B21" },
  Critical: { background: "#FEE2E2", color: "#991B1B" },
};

// ─── ResultCard ───────────────────────────────────────────────────
function ResultCard({ result, onReset }) {
  const { disease, crop, severity, confidence, treatment, prevention, notes } = result;
  const isHealthy = disease === "Healthy Plant";
  const isInvalid = disease === "Not a crop image";
  const sevStyle = SEV_STYLES[severity] || SEV_STYLES.None;

  return (
    <div style={{ animation: "fadeUp 0.35s ease forwards" }}>
      {/* Disease summary */}
      <div style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
          <div>
            <p style={{ fontSize: 11, fontWeight: 600, color: "#6B6B64", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>
              Analysis result
            </p>
            <p style={{ fontSize: 22, fontWeight: 600, color: "#1A1A18", lineHeight: 1.2, marginBottom: 3 }}>
              {isHealthy && "✅ "}{isInvalid && "⚠️ "}{disease}
            </p>
            {crop && <p style={{ fontSize: 15, color: "#6B6B64" }}>{crop}</p>}
          </div>
          {severity && (
            <span style={{
              padding: "5px 12px", borderRadius: 20,
              fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0,
              ...sevStyle,
            }}>
              {severity === "None" ? "✓ Healthy" : severity}
            </span>
          )}
        </div>
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          paddingTop: 12, borderTop: "1px solid #E8E3D9", fontSize: 13,
        }}>
          <span style={{ color: "#6B6B64" }}>Confidence</span>
          <ConfidenceDots level={confidence} />
          <span style={{ fontSize: 13, color: "#6B6B64" }}>{confidence}</span>
        </div>
      </div>

      {/* Treatment */}
      {treatment?.length > 0 && !isHealthy && !isInvalid && (
        <div style={cardStyle}>
          <div style={sectionTitleStyle}>
            <span style={{ fontSize: 17 }} aria-hidden="true">💊</span>
            Treatment steps
          </div>
          {treatment.map((step, i) => (
            <div key={i} style={{ display: "flex", gap: 12, marginBottom: i < treatment.length - 1 ? 12 : 0, alignItems: "flex-start" }}>
              <span style={{
                minWidth: 26, height: 26, borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 12, fontWeight: 700, flexShrink: 0,
                background: "#FEF3C7", color: "#92400E",
              }}>{i + 1}</span>
              <p style={{ fontSize: 15, color: "#3D3D38", lineHeight: 1.65, paddingTop: 3 }}>{step}</p>
            </div>
          ))}
        </div>
      )}

      {/* Prevention */}
      {prevention?.length > 0 && !isInvalid && (
        <div style={cardStyle}>
          <div style={sectionTitleStyle}>
            <span style={{ fontSize: 17 }} aria-hidden="true">🛡️</span>
            Prevention tips
          </div>
          {prevention.map((tip, i) => (
            <div key={i} style={{ display: "flex", gap: 12, marginBottom: i < prevention.length - 1 ? 12 : 0, alignItems: "flex-start" }}>
              <span style={{
                minWidth: 26, height: 26, borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 12, fontWeight: 700, flexShrink: 0,
                background: "#D8F3DC", color: "#1B4332",
              }}>✓</span>
              <p style={{ fontSize: 15, color: "#3D3D38", lineHeight: 1.65, paddingTop: 3 }}>{tip}</p>
            </div>
          ))}
        </div>
      )}

      {/* Notes */}
      {notes && notes !== "No additional notes" && (
        <div style={{
          background: "#EEF4FF", border: "1px solid #BDD3FC",
          borderRadius: 12, padding: "12px 16px", marginBottom: 12,
          display: "flex", gap: 8, fontSize: 14, color: "#1E3A8A", lineHeight: 1.6,
        }}>
          <span aria-hidden="true">ℹ️</span>
          <p>{notes}</p>
        </div>
      )}

      {/* Disclaimer */}
      <div style={{
        display: "flex", alignItems: "flex-start", gap: 8,
        background: "#E8E3D9", borderRadius: 12, padding: "12px 14px",
        marginBottom: 16, fontSize: 13, color: "#6B6B64", lineHeight: 1.6,
      }}>
        <span aria-hidden="true">⚠️</span>
        <p>For guidance only. Always verify with a local agronomist or agricultural extension officer before acting.</p>
      </div>

      <button onClick={onReset} style={{ ...btnPrimaryStyle, width: "100%", padding: 14 }}>
        <span aria-hidden="true">🔄</span>
        Analyze another crop
      </button>
    </div>
  );
}

// ─── Shared styles ────────────────────────────────────────────────
const cardStyle = {
  background: "#fff", border: "1px solid #D4CFC5",
  borderRadius: 16, padding: "18px 20px",
  marginBottom: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
};
const sectionTitleStyle = {
  display: "flex", alignItems: "center", gap: 8,
  fontSize: 13, fontWeight: 600, color: "#1A1A18",
  marginBottom: 14, textTransform: "uppercase", letterSpacing: "0.05em",
};
const btnStyle = {
  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
  padding: "14px 16px", borderRadius: 12,
  border: "1.5px solid #D4CFC5", background: "#fff",
  fontSize: 15, fontWeight: 500, color: "#3D3D38",
  cursor: "pointer", fontFamily: "inherit",
  boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
};
const btnPrimaryStyle = {
  ...btnStyle,
  background: "#2D6A4F", borderColor: "#2D6A4F", color: "#fff",
};

// ─── Main App ─────────────────────────────────────────────────────
export default function App() {
  const [image, setImage] = useState(null);
  const [mime, setMime]   = useState("image/jpeg");
  const [lang, setLang]   = useState("en");
  const [appState, setAppState] = useState("idle"); // idle | loading | result | error
  const [result, setResult]     = useState(null);
  const [error, setError]       = useState(null);
  const [loadStep, setLoadStep] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (appState === "loading") {
      timerRef.current = setInterval(() => setLoadStep((s) => s + 1), 3000);
    } else {
      clearInterval(timerRef.current);
      setLoadStep(0);
    }
    return () => clearInterval(timerRef.current);
  }, [appState]);

  const handleImage = (dataUrl, mimeType) => {
    setImage(dataUrl);
    setMime(mimeType || "image/jpeg");
    setResult(null);
    setError(null);
    setAppState("idle");
  };

  const handleClear = () => {
    setImage(null); setResult(null);
    setError(null); setAppState("idle");
  };

  const handleAnalyze = async () => {
    if (!image) return;
    setAppState("loading");
    setError(null);
    setResult(null);

    try {
      // Extract base64 from data URL (strips the "data:image/jpeg;base64," prefix)
      const base64Data = image.split(",")[1];
      const languageName = LANGUAGE_NAMES[lang] || "English";

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1024,
          system: buildSystemPrompt(languageName),
          messages: [{
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: mime, data: base64Data } },
              { type: "text", text: "Analyze this crop image for diseases or health issues." }
            ]
          }]
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `API error ${response.status}`);
      }

      const data = await response.json();
      const text = data?.content?.[0]?.text || "";
      const parsed = parseJSON(text);
      setResult(parsed);
      setAppState("result");
    } catch (err) {
      setError(err.message || "Analysis failed. Please try again.");
      setAppState("error");
    }
  };

  const handleReset = () => {
    setImage(null); setResult(null);
    setError(null); setAppState("idle");
  };

  return (
    <>
      <style>{`
        @keyframes load {
          0%   { width: 0%; margin-left: 0; }
          50%  { width: 60%; margin-left: 20%; }
          100% { width: 0%; margin-left: 100%; }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #F4F1EB; }
      `}</style>

      <div style={{
        minHeight: "100vh", maxWidth: 520, margin: "0 auto",
        display: "flex", flexDirection: "column",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: "#1A1A18", background: "#F4F1EB",
      }}>
        {/* Header */}
        <header style={{
          background: "#2D6A4F", padding: "16px 20px 14px",
          display: "flex", alignItems: "center", gap: 12,
          boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
        }}>
          <span style={{ fontSize: 26 }} aria-hidden="true">🌱</span>
          <div>
            <div style={{ fontSize: 20, fontWeight: 600, color: "#fff", letterSpacing: "-0.3px" }}>
              Crop Doctor
            </div>
            {/* BUG FIX: Updated subtitle to reflect actual AI provider */}
            <div style={{ fontSize: 12, color: "#D8F3DC", marginTop: 1 }}>
              Powered by Claude · AI crop analysis
            </div>
          </div>
        </header>

        {/* Main */}
        <main style={{ flex: 1, padding: "20px 16px 32px" }}>
          {appState !== "result" && (
            <>
              <LanguageSelector value={lang} onChange={setLang} />
              <UploadZone image={image} onImage={handleImage} onClear={handleClear} />
              {image && appState !== "loading" && (
                <button
                  onClick={handleAnalyze}
                  style={{ ...btnPrimaryStyle, width: "100%", padding: 15, fontSize: 16, marginBottom: 16 }}
                >
                  <span aria-hidden="true">🔍</span>
                  Analyze crop
                </button>
              )}
            </>
          )}

          {appState === "loading" && <LoadingState step={loadStep} />}

          {appState === "error" && error && (
            <div role="alert" style={{
              background: "#FEE2E2", border: "1px solid #F87171",
              borderRadius: 12, padding: "12px 16px", marginBottom: 14,
              display: "flex", alignItems: "flex-start", gap: 8,
              fontSize: 14, color: "#991B1B",
            }}>
              <span aria-hidden="true">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {appState === "result" && result && (
            <ResultCard result={result} onReset={handleReset} />
          )}
        </main>

        {/* Footer */}
        <footer style={{
          padding: "12px 16px", textAlign: "center",
          fontSize: 12, color: "#6B6B64",
          borderTop: "1px solid #D4CFC5", background: "#fff",
        }}>
          Crop Doctor · Climate Resilience Track · Kaggle Hackathon 2025
        </footer>
      </div>
    </>
  );
}
