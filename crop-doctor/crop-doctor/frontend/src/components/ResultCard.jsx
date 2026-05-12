function ConfidenceDots({ level }) {
  const filled = level === "High" ? 3 : level === "Medium" ? 2 : 1;
  return (
    <span className="confidence-dots" aria-label={`${level} confidence`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`dot ${i <= filled ? "filled" : ""}`} />
      ))}
    </span>
  );
}

export default function ResultCard({ result, onReset }) {
  const { disease, crop, severity, confidence, treatment, prevention, notes } = result;
  const isHealthy  = disease === "Healthy Plant";
  const isInvalid  = disease === "Not a crop image";

  return (
    <div className="results">

      {/* ── Disease summary ─────────────────────────────────── */}
      <div className="card">
        <div className="disease-header">
          <div>
            <p className="disease-detected">Analysis result</p>
            <p className="disease-name">
              {isHealthy  && "✅ "}
              {isInvalid  && "⚠️ "}
              {disease}
            </p>
            {crop && <p className="disease-crop">{crop}</p>}
          </div>
          {severity && (
            <span className={`severity-badge sev-${severity}`}>
              {severity === "None" ? "✓ Healthy" : severity}
            </span>
          )}
        </div>
        <div className="confidence-row">
          <span className="confidence-label">Confidence</span>
          <ConfidenceDots level={confidence} />
          <span style={{ fontSize: 13, color: "var(--ink-mute)" }}>{confidence}</span>
        </div>
      </div>

      {/* ── Treatment ───────────────────────────────────────── */}
      {treatment?.length > 0 && !isHealthy && !isInvalid && (
        <div className="card">
          <div className="card-section-title">
            <span className="section-icon" aria-hidden="true">💊</span>
            Treatment steps
          </div>
          {treatment.map((step, i) => (
            <div className="step-row" key={i}>
              <span className="step-num treatment">{i + 1}</span>
              <p className="step-text">{step}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Prevention ──────────────────────────────────────── */}
      {prevention?.length > 0 && !isInvalid && (
        <div className="card">
          <div className="card-section-title">
            <span className="section-icon" aria-hidden="true">🛡️</span>
            Prevention tips
          </div>
          {prevention.map((tip, i) => (
            <div className="step-row" key={i}>
              <span className="step-num prevention">✓</span>
              <p className="step-text">{tip}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Notes ───────────────────────────────────────────── */}
      {notes && notes !== "No additional notes" && (
        <div className="notes-card">
          <span aria-hidden="true">ℹ️</span>
          <p>{notes}</p>
        </div>
      )}

      {/* ── Disclaimer ──────────────────────────────────────── */}
      <div className="disclaimer">
        <span aria-hidden="true">⚠️</span>
        <p>
          For guidance only. Always verify the diagnosis and treatment with
          a local agronomist or agricultural extension officer before acting.
        </p>
      </div>

      {/* ── Reset ───────────────────────────────────────────── */}
      <button className="btn btn-primary" style={{ width: "100%", padding: "14px" }} onClick={onReset}>
        <span aria-hidden="true">🔄</span>
        Analyze another crop
      </button>
    </div>
  );
}
