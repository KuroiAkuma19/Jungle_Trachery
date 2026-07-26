import React, { useState, useRef } from 'react';
import { X } from 'lucide-react';

export default function CrystalTask({ onComplete, onClose }) {
  const [cleanliness, setCleanliness] = useState(0);
  const containerRef = useRef(null);

  const handlePointerMove = (e) => {
    // Increase cleanliness when pointer moves over the crystal
    if (e.buttons > 0 || e.type === 'touchmove') {
      setCleanliness(prev => {
        const next = prev + 1;
        if (next >= 100) {
          onComplete();
        }
        return next;
      });
    }
  };

  const getCrystalColor = () => {
    // Transitions from dull gray to bright cyan based on cleanliness
    const r = Math.floor(100 - cleanliness);
    const g = Math.floor(100 + (cleanliness * 1.55));
    const b = Math.floor(100 + (cleanliness * 1.55));
    return `rgb(${r}, ${g}, ${b})`;
  };

  return (
    <div className="task-container">
      <div className="task-header">
        <h2>Polish the Crystal</h2>
        <button className="btn btn-secondary" onClick={onClose} style={{ padding: '8px' }}>
          <X size={20} />
        </button>
      </div>
      <div className="task-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
        <p>Scrub the crystal to reveal its energy.</p>
        
        <div 
          ref={containerRef}
          onPointerMove={handlePointerMove}
          onTouchMove={handlePointerMove}
          style={{
            width: '150px',
            height: '200px',
            clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
            background: getCrystalColor(),
            border: '2px solid rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: `0 0 ${cleanliness}px ${getCrystalColor()}`
          }}
        >
          <span style={{ fontSize: '40px', opacity: (100 - cleanliness) / 100 }}>
            🧽
          </span>
        </div>
        
        <div style={{ width: '100%', height: '10px', background: '#333', borderRadius: '5px', overflow: 'hidden' }}>
          <div style={{ width: `${cleanliness}%`, height: '100%', background: '#00ffcc' }} />
        </div>
      </div>
    </div>
  );
}
