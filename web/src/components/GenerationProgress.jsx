import { useState, useEffect, useRef, useCallback } from 'react';
import { generatePet, subscribeProgress } from '../services/api';

const STAGE_MAP = {
  analyzing: { label: 'Analyzing Image', icon: '🔍' },
  matting: { label: 'Background Removal', icon: '✂️' },
  generating: { label: 'Pet Generation', icon: '✨' },
  packaging: { label: 'Packaging', icon: '📦' },
  done: { label: 'Complete!', icon: '🎉' },
  error: { label: 'Error', icon: '⚠️' },
};

export default function GenerationProgress({ file, cropData, onDone, onError }) {
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('analyzing');
  const [message, setMessage] = useState('Starting...');
  const [petName, setPetName] = useState(file?.name?.replace(/\.[^.]+$/, '') || 'My Pet');
  const cleanupRef = useRef(null);

  const startGeneration = useCallback(async () => {
    try {
      // Step 1: Upload and start generation
      const { jobId, name } = await generatePet(file, cropData);
      setPetName(name);

      // Step 2: Subscribe to SSE progress
      const cleanup = subscribeProgress(jobId, {
        onProgress: (data) => {
          setProgress(data.progress || 0);
          setStage(data.stage || 'analyzing');
          setMessage(data.message || '');
        },
        onComplete: ({ jobId }) => {
          onDone({ jobId, name });
        },
        onError: (err) => {
          onError(err.message);
        },
      });
      cleanupRef.current = cleanup;
    } catch (err) {
      onError(err.message || 'Failed to connect to server. Is the backend running?');
    }
  }, [file, cropData, onDone, onError]);

  useEffect(() => {
    startGeneration();
    return () => {
      if (cleanupRef.current) cleanupRef.current();
    };
  }, [startGeneration]);

  const stageInfo = STAGE_MAP[stage] || { label: stage, icon: '⏳' };

  return (
    <div className="generation-progress">
      <h3>{stageInfo.icon} Creating <strong>{petName}</strong></h3>
      <p className="gen-subtitle">{message}</p>

      <div className="progress-bar-container">
        <div className="progress-bar" style={{ width: `${progress}%` }} />
      </div>
      <p className="progress-pct">{progress}%</p>

      <div className="stage-indicator-text">
        {stageInfo.icon} {stageInfo.label}
      </div>

      <div className="progress-stages">
        {Object.entries(STAGE_MAP).filter(([k]) => k !== 'error' && k !== 'done').map(([key, info]) => {
          const stageOrder = ['analyzing', 'matting', 'generating', 'packaging'];
          const idx = stageOrder.indexOf(key);
          const currentIdx = stageOrder.indexOf(stage);
          const isDone = currentIdx > idx || stage === 'done';
          const isActive = key === stage;

          return (
            <div key={key} className={`progress-stage ${isDone ? 'completed' : ''} ${isActive ? 'active' : ''}`}>
              <div className="stage-indicator">{isDone ? '✓' : isActive ? '●' : idx + 1}</div>
              <div className="stage-info">
                <div className="stage-label">{info.icon} {info.label}</div>
              </div>
              {isActive && <div className="spinner-sm" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
