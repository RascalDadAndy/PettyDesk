import { getDownloadUrl } from '../services/api';

export default function ResultPreview({ result, onDownload, onStartOver }) {
  const downloadUrl = getDownloadUrl(result.jobId);

  const handleDownload = () => {
    window.open(downloadUrl, '_blank');
  };

  return (
    <div className="result-preview">
      <div className="result-header">
        <span className="result-icon">🎉</span>
        <h3>Your Pet is Ready!</h3>
      </div>

      <div className="result-card">
        <div className="result-pet-preview">
          <span style={{ fontSize: '80px' }}>🐱</span>
        </div>
        <div className="result-info">
          <h4>{result.name}</h4>
          <p className="result-desc">
            Your desktop pet has been generated as a ZIP package containing sprite animations and configuration.
          </p>
        </div>
      </div>

      <div className="result-actions">
        <button className="btn btn-primary" onClick={handleDownload}>
          📥 Download Pet Package
        </button>
        <button className="btn btn-secondary" onClick={onStartOver}>
          Create Another
        </button>
      </div>

      <p className="result-hint">
        After downloading, extract the ZIP and load it into the Desktop Pet Player to see your pet come alive on your desktop!
      </p>
    </div>
  );
}
