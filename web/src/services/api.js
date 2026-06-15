// ============================================================
// API Layer — Desktop Pet Generator
// ============================================================

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000/api';

/**
 * Upload a photo to the backend and start pet generation.
 * Returns the jobId for progress tracking.
 */
export async function generatePet(file, cropData) {
  const formData = new FormData();
  formData.append('photo', file);

  const response = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || `Upload failed: ${response.status}`);
  }

  const result = await response.json();
  return { jobId: result.jobId, name: file.name.replace(/\.[^.]+$/, '') || 'My Pet' };
}

/**
 * Subscribe to SSE progress events for a job.
 * Calls onProgress({ stage, progress, message }) for each event.
 * Calls onComplete({ jobId }) when done.
 * Returns an abort function to cancel.
 */
export function subscribeProgress(jobId, { onProgress, onComplete, onError }) {
  const eventSource = new EventSource(`${API_BASE}/sse/${jobId}`);

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.stage === 'done') {
        onComplete({ jobId });
        eventSource.close();
      } else if (data.stage === 'error') {
        onError(new Error(data.message || 'Generation failed'));
        eventSource.close();
      } else {
        onProgress(data);
      }
    } catch (e) {
      // ignore parse errors
    }
  };

  eventSource.onerror = () => {
    eventSource.close();
    onError(new Error('Connection lost'));
  };

  return () => eventSource.close();
}

/**
 * Download a generated pet ZIP package.
 */
export function getDownloadUrl(jobId) {
  return `${API_BASE}/download/${jobId}`;
}
