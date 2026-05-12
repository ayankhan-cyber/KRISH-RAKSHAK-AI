import { useState, useEffect, useRef } from "react";
import LanguageSelector from "./components/LanguageSelector";
import UploadZone       from "./components/UploadZone";
import LoadingState     from "./components/LoadingState";
import ResultCard       from "./components/ResultCard";

const API_BASE = import.meta.env.VITE_API_URL || "";

export default function App() {
  const [image, setImage]   = useState(null); // data URL for preview
  const [mime,  setMime]    = useState("image/jpeg");
  const [lang,  setLang]    = useState("en");
  const [state, setState]   = useState("idle"); // idle | loading | result | error
  const [result, setResult] = useState(null);
  const [error,  setError]  = useState(null);
  const [loadStep, setLoadStep] = useState(0);
  const timerRef = useRef(null);

  // Cycle loading messages
  useEffect(() => {
    if (state === "loading") {
      timerRef.current = setInterval(() => setLoadStep((s) => s + 1), 3000);
    } else {
      clearInterval(timerRef.current);
      setLoadStep(0);
    }
    return () => clearInterval(timerRef.current);
  }, [state]);

  const handleImage = (dataUrl, mimeType) => {
    setImage(dataUrl);
    setMime(mimeType || "image/jpeg");
    setResult(null);
    setError(null);
    setState("idle");
  };

  const handleClear = () => {
    setImage(null);
    setResult(null);
    setError(null);
    setState("idle");
  };

  const handleAnalyze = async () => {
    if (!image) return;
    setState("loading");
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, language: lang }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Server error");

      setResult(data.result);
      setState("result");
    } catch (err) {
      setError(err.message || "Analysis failed. Check your connection.");
      setState("error");
    }
  };

  const handleReset = () => {
    setImage(null);
    setResult(null);
    setError(null);
    setState("idle");
  };

  return (
    <div className="app">
      {/* ── Header ──────────────────────────────────── */}
      <header className="header">
        <span className="header-icon" aria-hidden="true">🌱</span>
        <div>
          <div className="header-title">Crop Doctor</div>
          <div className="header-sub">Powered by Gemma 4 · Works offline</div>
        </div>
      </header>

      {/* ── Main ────────────────────────────────────── */}
      <main className="main">

        {state !== "result" && (
          <>
            {/* Language */}
            <LanguageSelector value={lang} onChange={setLang} />

            {/* Upload */}
            <UploadZone image={image} onImage={handleImage} onClear={handleClear} />

            {/* Analyze button */}
            {image && state !== "loading" && (
              <button
                className="btn btn-primary"
                style={{ width: "100%", padding: "15px", fontSize: 16, marginBottom: 16 }}
                onClick={handleAnalyze}
              >
                <span aria-hidden="true">🔍</span>
                Analyze crop
              </button>
            )}
          </>
        )}

        {/* Loading */}
        {state === "loading" && (
          <div style={{ marginTop: 8 }}>
            <LoadingState step={loadStep} />
          </div>
        )}

        {/* Error */}
        {state === "error" && error && (
          <div className="error-banner" role="alert">
            <span aria-hidden="true">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Result */}
        {state === "result" && result && (
          <ResultCard result={result} onReset={handleReset} />
        )}
      </main>

      {/* ── Footer ──────────────────────────────────── */}
      <footer className="footer">
        Crop Doctor · Climate Resilience Track · Kaggle Hackathon 2025
      </footer>
    </div>
  );
}
