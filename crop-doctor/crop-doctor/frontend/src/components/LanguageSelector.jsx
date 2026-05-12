const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिंदी" },
  { code: "mr", label: "मराठी" },
  { code: "sw", label: "Kiswahili" },
  { code: "es", label: "Español" },
];

export default function LanguageSelector({ value, onChange }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <span className="section-label">Language / भाषा / Lugha</span>
      <div className="lang-grid">
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            className={`lang-btn ${value === l.code ? "active" : ""}`}
            onClick={() => onChange(l.code)}
            aria-pressed={value === l.code}
          >
            {l.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export { LANGUAGES };
