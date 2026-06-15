// ============================================================
// API Layer — Desktop Pet Generator
// ============================================================
// Switch between mock and production by changing USE_MOCK below.
// Production mode calls the real backend API endpoints.
// Mock mode simulates responses for development/testing.
// ============================================================

const USE_MOCK = true;

// Production API base URL — update this to your backend address
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api';

// ============================================================
// Mock implementation
// ============================================================

/**
 * Generate a placeholder pet image as a data URL.
 * This creates a simple procedural "pet" from the upload for demo purposes.
 */
async function generateMockPet(file, cropData) {
  // Simulate network delay
  await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800));

  // Create a canvas to generate a sample pet image
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Fun gradient background
  const gradient = ctx.createLinearGradient(0, 0, 256, 256);
  const colors = [
    ['#6c5ce7', '#a29bfe'],
    ['#fd79a8', '#e84393'],
    ['#00cec9', '#0984e3'],
    ['#fdcb6e', '#e17055'],
    ['#55efc4', '#00b894'],
  ];
  const palette = colors[Math.floor(Math.random() * colors.length)];
  gradient.addColorStop(0, palette[0]);
  gradient.addColorStop(1, palette[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);

  // Draw a cute pet body (circle)
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(128, 150, 60, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.beginPath();
  ctx.arc(85, 95, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(171, 95, 22, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#2d3436';
  ctx.beginPath();
  ctx.arc(108, 135, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(148, 135, 8, 0, Math.PI * 2);
  ctx.fill();

  // Eye shine
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(111, 132, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(151, 132, 3, 0, Math.PI * 2);
  ctx.fill();

  // Nose
  ctx.fillStyle = '#ff7675';
  ctx.beginPath();
  ctx.arc(128, 152, 5, 0, Math.PI * 2);
  ctx.fill();

  // Mouth
  ctx.strokeStyle = '#636e72';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(120, 160, 8, 0, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(136, 160, 8, 0, Math.PI);
  ctx.stroke();

  // Paws
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(90, 195, 18, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(166, 195, 18, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tail
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(180, 140);
  ctx.quadraticCurveTo(210, 100, 200, 70);
  ctx.stroke();

  const dataUrl = canvas.toDataURL('image/png');

  return {
    id: Date.now(),
    name: file?.name?.replace(/\.[^.]+$/, '') || 'My Pet',
    image: dataUrl,
    dataUrl: dataUrl,
    fileName: `desktop-pet-${Date.now()}.png`,
    format: 'png',
    size: Math.round(dataUrl.length * 0.75), // Approximate binary size
  };
}

// ============================================================
// Production implementation (uncomment and configure)
// ============================================================

/**
 * Upload a photo to the backend for pet generation.
 * POST /api/generate
 */
// async function generateProdPet(file, cropData) {
//   const formData = new FormData();
//   formData.append('image', file);
//   formData.append('crop_x', cropData.x);
//   formData.append('crop_y', cropData.y);
//   formData.append('crop_width', cropData.width);
//   formData.append('crop_height', cropData.height);
//
//   const response = await fetch(`${API_BASE}/generate`, {
//     method: 'POST',
//     body: formData,
//   });
//
//   if (!response.ok) {
//     const error = await response.json().catch(() => ({}));
//     throw new Error(error.message || `Generation failed: ${response.status}`);
//   }
//
//   const result = await response.json();
//   return result;
// }

// ============================================================
// Exported API
// ============================================================

/**
 * Generate a desktop pet from the given file and crop data.
 *
 * @param {File} file - The uploaded image file
 * @param {Object} cropData - Crop region as percentages { x, y, width, height }
 * @returns {Promise<Object>} Result with { image/dataUrl, name, fileName }
 */
export async function generatePet(file, cropData) {
  if (USE_MOCK) {
    return generateMockPet(file, cropData);
  }
  // Production mode — uncomment when backend is ready:
  // return generateProdPet(file, cropData);
  throw new Error('Production API not configured. Set USE_MOCK=false and configure API_BASE.');
}

/**
 * Download a generated pet file (for backend-hosted files).
 *
 * @param {string} petId - The ID of the generated pet
 * @returns {Promise<Blob>} The pet file blob
 */
export async function downloadPet(petId) {
  if (USE_MOCK) {
    throw new Error('Download not available in mock mode.');
  }
  const response = await fetch(`${API_BASE}/pets/${petId}/download`);
  if (!response.ok) {
    throw new Error(`Download failed: ${response.status}`);
  }
  return response.blob();
}
