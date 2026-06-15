import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * useGenerationProgress — Hook that manages a multi-stage generation workflow.
 *
 * Provides stage-by-stage progress tracking suitable for SSE or polling.
 * Currently simulates progress for development; in production, connect to
 * an EventSource (SSE) or polling endpoint.
 *
 * @param {Object} options
 * @param {File} options.file - The uploaded image file
 * @param {Object} options.cropData - Crop region data
 * @param {Function} options.onComplete - Called with the final result
 * @param {Function} options.onError - Called with an error message
 * @returns {{ stage: number, stages: Array, progress: number[], completed: boolean[] }}
 */
export default function useGenerationProgress({ file, cropData, onComplete, onError }) {
  const [stage, setStage] = useState(0);
  const [progress, setProgress] = useState([0, 0, 0, 0]);
  const [completed, setCompleted] = useState([false, false, false, false]);
  const [overallProgress, setOverallProgress] = useState(0);
  const cancelledRef = useRef(false);
  const timerRef = useRef(null);

  const stages = [
    { key: 'analyzing', label: 'Analyzing Image' },
    { key: 'matting', label: 'Background Removal' },
    { key: 'generating', label: 'Pet Generation' },
    { key: 'packaging', label: 'Packaging' },
  ];

  // Cleanup
  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  // Simulate progress stages
  useEffect(() => {
    if (!file) return;

    let currentStage = 0;

    const advance = () => {
      if (cancelledRef.current) return;

      setStage(currentStage);

      setProgress((prev) => {
        const next = [...prev];
        // Animate progress towards 100
        next[currentStage] = Math.min(100, (next[currentStage] || 0) + 5 + Math.random() * 15);
        return next;
      });

      setProgress((prev) => {
        const stageIdx = currentStage;

        if (prev[stageIdx] >= 100) {
          // Mark current stage complete
          setCompleted((c) => {
            const nc = [...c];
            nc[stageIdx] = true;
            return nc;
          });

          currentStage++;

          if (currentStage >= 4) {
            // All stages done
            setOverallProgress(100);
            if (onComplete) {
              onComplete({ stage: 'done' });
            }
            return prev;
          }

          setStage(currentStage);
        }

        // Update overall progress
        const base = currentStage * 25;
        const stagePct = prev[currentStage] || 0;
        setOverallProgress(Math.min(100, base + (stagePct / 100) * 25));

        return prev;
      });

      if (currentStage < 4) {
        timerRef.current = setTimeout(advance, 200 + Math.random() * 400);
      }
    };

    // Start the simulation
    timerRef.current = setTimeout(advance, 500);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [file, cropData, onComplete, onError]);

  return {
    stage,
    stages,
    progress,
    completed,
    overallProgress,
  };
}
