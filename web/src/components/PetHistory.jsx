export default function PetHistory({ history, onDelete, onDownload }) {
  if (!history || history.length === 0) {
    return (
      <div className="pet-history">
        <h3>🐾 My Pets</h3>
        <div className="history-empty">
          <span className="history-empty-icon">🖼️</span>
          <p>No pets generated yet.</p>
          <p style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
            Upload a photo to create your first!
          </p>
        </div>
      </div>
    );
  }

  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="pet-history">
      <h3>🐾 My Pets ({history.length})</h3>
      <div className="history-list">
        {history.map((pet) => (
          <div key={pet.id} className="history-item">
            {pet.image ? (
              <img
                src={pet.image}
                alt={pet.name}
                className="history-item-image"
              />
            ) : (
              <div
                className="history-item-image"
                style={{
                  background: 'var(--color-surface-hover)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.2rem',
                }}
              >
                🐾
              </div>
            )}
            <div className="history-item-info">
              <div className="history-item-name">{pet.name}</div>
              <div className="history-item-date">{formatDate(pet.createdAt)}</div>
            </div>
            <div className="history-item-actions">
              {pet.image && (
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => onDownload(pet.image, pet.fileName || 'desktop-pet.png')}
                  title="Download"
                >
                  💾
                </button>
              )}
              <button
                className="btn btn-sm btn-danger"
                onClick={() => onDelete(pet.id)}
                title="Delete"
              >
                🗑️
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
