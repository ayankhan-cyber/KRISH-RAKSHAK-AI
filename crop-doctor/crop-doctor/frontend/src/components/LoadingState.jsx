const MESSAGES = [
  "Reading your crop photo…",
  "Identifying disease patterns…",
  "Checking treatment database…",
  "Preparing your diagnosis…",
];

export default function LoadingState({ step = 0 }) {
  return (
    <div className="loading-card" role="status" aria-live="polite">
      <div style={{ fontSize: 48 }} aria-hidden="true">🔬</div>
      <p className="loading-title">{MESSAGES[step % MESSAGES.length]}</p>
      <p className="loading-sub">This takes 5–15 seconds</p>
      <div className="loading-bar" aria-hidden="true">
        <div className="loading-bar-fill" />
      </div>
    </div>
  );
}
