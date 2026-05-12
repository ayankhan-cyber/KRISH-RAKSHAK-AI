import { useRef, useState } from "react";

export default function UploadZone({ image, onImage, onClear }) {
  const fileRef = useRef();
  const camRef  = useRef();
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
      {/* Hidden file inputs */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => processFile(e.target.files[0])}
      />
      <input
        ref={camRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: "none" }}
        onChange={(e) => processFile(e.target.files[0])}
      />

      {/* Drop zone */}
      <div
        className={`upload-zone ${drag ? "drag-over" : ""} ${image ? "has-image" : ""}`}
        onDrop={onDrop}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onClick={!image ? () => fileRef.current?.click() : undefined}
        role={!image ? "button" : undefined}
        tabIndex={!image ? 0 : undefined}
        aria-label={!image ? "Upload crop photo" : "Crop photo preview"}
        onKeyDown={!image ? (e) => e.key === "Enter" && fileRef.current?.click() : undefined}
      >
        {image ? (
          <>
            <img src={image} alt="Uploaded crop" className="preview-img" />
            <button
              className="preview-change"
              onClick={(e) => { e.stopPropagation(); onClear(); }}
              aria-label="Change image"
            >
              ✕ Change
            </button>
          </>
        ) : (
          <div className="upload-placeholder">
            <span className="upload-icon" aria-hidden="true">🌿</span>
            <p className="upload-title">Upload crop photo</p>
            <p className="upload-sub">Tap to browse · drag &amp; drop</p>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className={`btn-row ${image ? "" : "single"}`} style={image ? {} : { gridTemplateColumns: "1fr 1fr" }}>
        <button className="btn" onClick={() => camRef.current?.click()}>
          <span className="btn-icon" aria-hidden="true">📷</span>
          Use camera
        </button>
        {!image && (
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <span className="btn-icon" aria-hidden="true">📁</span>
            Browse files
          </button>
        )}
      </div>
    </>
  );
}
