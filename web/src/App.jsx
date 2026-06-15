import { useState, useCallback, useRef } from 'react';
import UploadZone from './components/UploadZone';
import CropPreview from './components/CropPreview';
import GenerationProgress from './components/GenerationProgress';
import ResultPreview from './components/ResultPreview';
import PetHistory from './components/PetHistory';

const STEPS = ['idle', 'uploading', 'crop', 'generating', 'done', 'error'];

function App() {
  const [step, setStep] = useState('idle');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [cropData, setCropData] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('desktopPetHistory') || '[]');
    } catch {
      return [];
    }
  });

  const objUrlRef = useRef(null);

  // Revoke old blob URL on unmount or file change
  const setFile = useCallback((file) => {
    if (objUrlRef.current) {
      URL.revokeObjectURL(objUrlRef.current);
      objUrlRef.current = null;
    }
    setUploadedFile(file);
    if (file) {
      objUrlRef.current = URL.createObjectURL(file);
    }
  }, []);

  // Cleanup on unmount
  const cleanupRef = useRef(objUrlRef);
  cleanupRef.current = objUrlRef;

  // Persist history to localStorage
  const updateHistory = useCallback((newHistory) => {
    setHistory(newHistory);
    localStorage.setItem('desktopPetHistory', JSON.stringify(newHistory));
  }, []);

  const addToHistory = useCallback((pet) => {
    setHistory((prev) => {
      const entry = {
        id: Date.now(),
        name: pet.name || 'My Pet',
        image: pet.dataUrl || pet.image,
        fileName: pet.fileName,
        createdAt: new Date().toISOString(),
      };
      const updated = [entry, ...prev].slice(0, 50);
      localStorage.setItem('desktopPetHistory', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const deleteFromHistory = useCallback((id) => {
    setHistory((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      localStorage.setItem('desktopPetHistory', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const handleFileSelected = useCallback((file) => {
    setFile(file);
    setError(null);
    setStep('crop');
  }, [setFile]);

  const handleCropConfirm = useCallback((crop) => {
    setCropData(crop);
    setError(null);
    setStep('generating');
  }, []);

  const handleCropCancel = useCallback(() => {
    setFile(null);
    setCropData(null);
    setStep('idle');
  }, [setFile]);

  const handleGenerationDone = useCallback((petResult) => {
    setResult(petResult);
    setStep('done');
    addToHistory(petResult);
  }, [addToHistory]);

  const handleGenerationError = useCallback((errMsg) => {
    setError(errMsg);
    setStep('error');
  }, []);

  const handleRetry = useCallback(() => {
    if (uploadedFile) {
      setError(null);
      setStep('crop');
    } else {
      setError(null);
      setStep('idle');
      setFile(null);
    }
  }, [uploadedFile, setFile]);

  const handleStartOver = useCallback(() => {
    setFile(null);
    setCropData(null);
    setResult(null);
    setError(null);
    setStep('idle');
  }, [setFile]);

  const handleDownload = useCallback((url, filename) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'desktop-pet.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">
          <span className="title-icon">🐾</span>
          Desktop Pet Generator
        </h1>
        <p className="app-subtitle">Upload a photo and bring your pet to life on your desktop</p>
      </header>

      <div className="app-layout">
        <main className="app-main">
          {/* Step 1: Upload */}
          {(step === 'idle' || step === 'uploading') && (
            <UploadZone
              onFileSelected={handleFileSelected}
              isUploading={step === 'uploading'}
            />
          )}

          {/* Step 2: Crop */}
          {step === 'crop' && uploadedFile && (
            <CropPreview
              file={uploadedFile}
              blobUrl={objUrlRef.current}
              onConfirm={handleCropConfirm}
              onCancel={handleCropCancel}
            />
          )}

          {/* Step 3: Generation Progress */}
          {step === 'generating' && uploadedFile && (
            <GenerationProgress
              file={uploadedFile}
              cropData={cropData}
              onDone={handleGenerationDone}
              onError={handleGenerationError}
            />
          )}

          {/* Step 4: Result Preview */}
          {step === 'done' && result && (
            <ResultPreview
              result={result}
              onDownload={handleDownload}
              onStartOver={handleStartOver}
            />
          )}

          {/* Error State */}
          {step === 'error' && (
            <div className="error-state">
              <div className="error-banner">
                <span className="error-icon">⚠️</span>
                <div className="error-content">
                  <h3>Something went wrong</h3>
                  <p>{error || 'An unexpected error occurred during generation.'}</p>
                </div>
              </div>
              <div className="error-actions">
                <button className="btn btn-primary" onClick={handleRetry}>
                  Try Again
                </button>
                <button className="btn btn-secondary" onClick={handleStartOver}>
                  Start Over
                </button>
              </div>
            </div>
          )}
        </main>

        <aside className="app-sidebar">
          <PetHistory
            history={history}
            onDelete={deleteFromHistory}
            onDownload={handleDownload}
          />
        </aside>
      </div>

      <footer className="app-footer">
        <p>Desktop Pet Generator — Turn your photos into interactive desktop companions</p>
      </footer>
    </div>
  );
}

export default App;
