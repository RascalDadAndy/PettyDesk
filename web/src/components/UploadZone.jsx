import { useState, useRef, useCallback } from 'react';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

export default function UploadZone({ onFileSelected, isUploading }) {
  const [dragOver, setDragOver] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const validateFile = useCallback((file) => {
    if (!file) return 'No file selected.';
    if (!ALLOWED_TYPES.includes(file.type)) {
      return `Unsupported format: ${file.type || 'unknown'}. Please upload JPEG, PNG, or WebP.`;
    }
    if (file.size > MAX_SIZE) {
      return `File too large (${formatFileSize(file.size)}). Maximum is 10 MB.`;
    }
    return null;
  }, []);

  const handleFile = useCallback((file) => {
    // Revoke previous preview URL
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      setPreviewFile(null);
      setPreviewUrl(null);
      return;
    }

    setError(null);
    setPreviewFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    onFileSelected(file);
  }, [validateFile, onFileSelected, previewUrl]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleInputChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // Reset input so same file can be re-selected
    e.target.value = '';
  }, [handleFile]);

  return (
    <div className="upload-section">
      <div
        className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          onChange={handleInputChange}
          style={{ display: 'none' }}
          aria-label="Upload image file"
        />

        <span className="upload-icon">📸</span>
        <h3>{isUploading ? 'Uploading...' : 'Drop your photo here'}</h3>
        <p>or click to browse files</p>
        <p className="upload-formats">
          Supported: JPEG, PNG, WebP — Max 10 MB
        </p>

        {error && (
          <div className="upload-error" style={{
            color: 'var(--color-error)',
            fontSize: '0.85rem',
            marginTop: '0.75rem',
            fontWeight: 500,
          }}>
            {error}
          </div>
        )}

        {previewFile && !error && (
          <div className="file-preview-info">
            {previewUrl && (
              <img
                src={previewUrl}
                alt={previewFile.name}
                className="file-preview-thumb"
              />
            )}
            <div className="file-preview-details">
              <div className="file-preview-name">{previewFile.name}</div>
              <div className="file-preview-size">{formatFileSize(previewFile.size)}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
