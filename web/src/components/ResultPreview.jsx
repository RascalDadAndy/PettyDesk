import { useState } from 'react';

export default function ResultPreview({ result, onDownload, onStartOver }) {
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = () => {
    if (result.dataUrl) {
      onDownload(result.dataUrl, result.fileName || 'desktop-pet.png');
      setDownloaded(true);
    }
  };

  const imageSrc = result.dataUrl || result.image;

  return (
    <div className="result-preview">
      <h3>🎉 Your Pet is Ready!</h3>
      <p className="result-desc">
        Your desktop companion has been generated successfully.
      </p>

      <div className="result-image-wrapper">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt="Generated desktop pet"
            className="result-image"
          />
        ) : (
          <div className="result-placeholder" style={{
            padding: '4rem',
            background: 'var(--color-surface-hover)',
            color: 'var(--color-text-muted)',
            fontSize: '3rem',
          }}>
            🐾
          </div>
        )}
      </div>

      {result.fileName && (
        <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
          File: {result.fileName}
        </p>
      )}

      <div className="result-actions">
        <button
          className="btn btn-primary"
          onClick={handleDownload}
          disabled={!imageSrc}
        >
          {downloaded ? '✅ Downloaded' : '💾 Download Pet'}
        </button>
        <button className="btn btn-secondary" onClick={onStartOver}>
          Create Another
        </button>
      </div>
    </div>
  );
}
