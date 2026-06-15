import { useState, useEffect, useRef, useCallback } from 'react';
import { generatePet } from '../services/api';

const STAGES = [
  { key: 'analyzing', label: 'Analyzing Image', detail: 'Detecting subject and features...' },
  { key: 'matting', label: 'Background Removal', detail: 'Creating transparency mask...' },
  { key: 'generating', label: 'Pet Generation', detail: 'Building your desktop companion...' },
  { key: 'packaging', label: 'Packaging', detail: 'Bundling sprite sheets and animations...' },
];

export default function GenerationProgress({ file, cropData, onDone, onError }) {
  const [activeStage, setActiveStage] = useState(0);
  const [stageProgress, setStageProgress] = useState([0, 0, 0, 0]);
  const [completed, setCompleted] = useState([false, false, false, false]);
  const intervalRef = useRef(null);
  const cancelledRef = useRef(false);

  const simulateProgress = useCallback(async () => {
    cancelledRef.current = false;

    for (let i = 0; i < STAGES.length; i++) {
      if (cancelledRef.current) return;

      setActiveStage(i);

      // Simulate progress within this stage
      for (let p = 0; p <= 100; p += Math.random() * 8 + 2) {
        if (cancelledRef.current) return;
        await new Promise((r) => setTimeout(r, 150 + Math.random() * 300));
        setStageProgress((prev) => {
          const next = [...prev];
          next[i] = Math.min(100, p);
          return next;
        });
      }

      // Ensure 100%
      setStageProgress((prev) => {
        const next = [...prev];
        next[i] = 100;
        return next;
      });

      setCompleted((prev) => {
        const next = [...prev];
        next[i] = true;
        return next;
      });

      // Small delay between stages
      await new Promise((r) => setTimeout(r, 400));
    }

    if (cancelledRef.current) return;

    // Call the actual API (mock) to get result
    try {
      const result = await generatePet(file, cropData);
      if (!cancelledRef.current) {
        onDone(result);
      }
    } catch (err) {
      if (!cancelledRef.current) {
        onError(err.message || 'Generation failed. Please try again.');
      }
    }
  }, [file, cropData, onDone, onError]);

  useEffect(() => {
    simulateProgress();

    return () => {
      cancelledRef.current = true;
    };
  }, [simulateProgress]);

  return (
    <div className="generation-progress">
      <h3>Creating Your Pet</h3>
      <p className="gen-subtitle">This may take a moment...</p>

      <div className="progress-stages">
        {STAGES.map((stage, idx) => {
          const isActive = idx === activeStage;
          const isCompleted = completed[idx];
          const progress = stageProgress[idx];

          let statusClass = '';
          if (isCompleted) statusClass = 'completed';
          else if (isActive) statusClass = 'active';

          return (
            <div key={stage.key} className={`progress-stage ${statusClass}`}>
              <div className="stage-indicator">
                {isCompleted ? '✓' : isActive ? '●' : (idx + 1)}
              </div>
              <div className="stage-info">
                <div className="stage-label">{stage.label}</div>
                {isActive && (
                  <>
                    <div className="stage-detail">{stage.detail}</div>
                    <div className="stage-bar">
                      <div
                        className="stage-bar-fill"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </>
                )}
                {isCompleted && (
                  <div className="stage-detail">Done</div>
                )}
              </div>
              {isActive && <div className="spinner-sm" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
