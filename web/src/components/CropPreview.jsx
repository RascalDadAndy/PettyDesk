import { useState, useRef, useCallback, useMemo, useEffect } from 'react';

const CROP_MIN_SIZE = 50;
const HANDLE_SIZE = 12;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export default function CropPreview({ file, blobUrl, onConfirm, onCancel }) {
  const wrapperRef = useRef(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [crop, setCrop] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [dragging, setDragging] = useState(null); // null | 'move' | 'nw' | 'ne' | 'sw' | 'se'
  const dragStartRef = useRef(null);

  // Load image to get natural dimensions
  const imgRef = useRef(null);

  // Stable blob URL via useMemo
  const imageUrl = useMemo(() => blobUrl, [blobUrl]);

  // Initialize crop box when image loads
  const handleImageLoad = useCallback((e) => {
    const img = e.target;
    const naturalW = img.naturalWidth;
    const naturalH = img.naturalHeight;
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const displayW = wrapper.clientWidth;
    const displayH = (naturalH / naturalW) * displayW;

    setImageSize({ width: displayW, height: displayH });

    // Default crop: centered square, 70% of smaller dimension
    const cropSize = Math.round(Math.min(displayW, displayH) * 0.7);
    setCrop({
      x: Math.round((displayW - cropSize) / 2),
      y: Math.round((displayH - cropSize) / 2),
      w: cropSize,
      h: cropSize,
    });
  }, []);

  // Generic pointer handler — works for both mouse and touch
  const getPointerPos = useCallback((e, wrapperRect) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - wrapperRect.left,
      y: clientY - wrapperRect.top,
    };
  }, []);

  const handlePointerDown = useCallback((e, handle) => {
    e.preventDefault();
    e.stopPropagation();
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    const pos = getPointerPos(e, rect);
    setDragging(handle);
    dragStartRef.current = { ...pos, crop: { ...crop } };
  }, [crop, getPointerPos]);

  const handlePointerMove = useCallback((e) => {
    if (!dragging || !dragStartRef.current) return;
    e.preventDefault();

    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    const pos = getPointerPos(e, rect);

    const start = dragStartRef.current;
    const dx = pos.x - start.x;
    const dy = pos.y - start.y;
    const maxW = imageSize.width;
    const maxH = imageSize.height;

    let newCrop = { ...start.crop };

    if (dragging === 'move') {
      newCrop.x = clamp(start.crop.x + dx, 0, maxW - start.crop.w);
      newCrop.y = clamp(start.crop.y + dy, 0, maxH - start.crop.h);
    } else if (dragging === 'se') {
      newCrop.w = clamp(start.crop.w + dx, CROP_MIN_SIZE, maxW - start.crop.x);
      newCrop.h = clamp(start.crop.h + dy, CROP_MIN_SIZE, maxH - start.crop.y);
    } else if (dragging === 'sw') {
      newCrop.x = clamp(start.crop.x + dx, 0, start.crop.x + start.crop.w - CROP_MIN_SIZE);
      newCrop.w = start.crop.x + start.crop.w - newCrop.x;
      newCrop.h = clamp(start.crop.h + dy, CROP_MIN_SIZE, maxH - start.crop.y);
    } else if (dragging === 'ne') {
      newCrop.y = clamp(start.crop.y + dy, 0, start.crop.y + start.crop.h - CROP_MIN_SIZE);
      newCrop.h = start.crop.y + start.crop.h - newCrop.y;
      newCrop.w = clamp(start.crop.w + dx, CROP_MIN_SIZE, maxW - start.crop.x);
    } else if (dragging === 'nw') {
      newCrop.x = clamp(start.crop.x + dx, 0, start.crop.x + start.crop.w - CROP_MIN_SIZE);
      newCrop.w = start.crop.x + start.crop.w - newCrop.x;
      newCrop.y = clamp(start.crop.y + dy, 0, start.crop.y + start.crop.h - CROP_MIN_SIZE);
      newCrop.h = start.crop.y + start.crop.h - newCrop.y;
    }

    setCrop(newCrop);
  }, [dragging, imageSize, getPointerPos]);

  const handlePointerUp = useCallback(() => {
    setDragging(null);
    dragStartRef.current = null;
  }, []);

  // Attach global move/up listeners
  useEffect(() => {
    if (!dragging) return;

    const onMove = (e) => handlePointerMove(e);
    const onUp = () => handlePointerUp();

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, [dragging, handlePointerMove, handlePointerUp]);

  const handleConfirm = useCallback(() => {
    // Calculate crop as percentage of image for the backend
    const cropPercent = {
      x: crop.x / imageSize.width,
      y: crop.y / imageSize.height,
      width: crop.w / imageSize.width,
      height: crop.h / imageSize.height,
      // Also pass pixel values
      px: crop,
      imgSize: imageSize,
    };
    onConfirm(cropPercent);
  }, [crop, imageSize, onConfirm]);

  return (
    <div className="crop-container">
      <h3>Crop Your Photo</h3>
      <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
        Drag the box to position it. Drag the corners to resize.
      </p>

      <div
        ref={wrapperRef}
        className="crop-canvas-wrapper"
        style={{ height: imageSize.height || 'auto', minHeight: '200px' }}
      >
        {imageUrl && (
          <img
            ref={imgRef}
            src={imageUrl}
            alt={file?.name || 'Upload preview'}
            className="crop-image"
            onLoad={handleImageLoad}
            draggable={false}
          />
        )}

        {imageSize.width > 0 && crop.w > 0 && (
          <div
            className="crop-box"
            style={{
              left: crop.x,
              top: crop.y,
              width: crop.w,
              height: crop.h,
            }}
            onMouseDown={(e) => handlePointerDown(e, 'move')}
            onTouchStart={(e) => handlePointerDown(e, 'move')}
          >
            {/* Resize handles */}
            <div
              className="crop-handle crop-handle-nw"
              onMouseDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'nw'); }}
              onTouchStart={(e) => { e.stopPropagation(); handlePointerDown(e, 'nw'); }}
            />
            <div
              className="crop-handle crop-handle-ne"
              onMouseDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'ne'); }}
              onTouchStart={(e) => { e.stopPropagation(); handlePointerDown(e, 'ne'); }}
            />
            <div
              className="crop-handle crop-handle-sw"
              onMouseDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'sw'); }}
              onTouchStart={(e) => { e.stopPropagation(); handlePointerDown(e, 'sw'); }}
            />
            <div
              className="crop-handle crop-handle-se"
              onMouseDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'se'); }}
              onTouchStart={(e) => { e.stopPropagation(); handlePointerDown(e, 'se'); }}
            />
          </div>
        )}
      </div>

      <div className="crop-actions">
        <button className="btn btn-primary" onClick={handleConfirm} disabled={!crop.w}>
          ✅ Confirm &amp; Generate
        </button>
        <button className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
