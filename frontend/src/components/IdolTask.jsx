import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function IdolTask({ onComplete, onClose }) {
  const [progress, setProgress] = useState(0);

  const handleChange = (e) => {
    const val = parseInt(e.target.value);
    setProgress(val);
    if (val >= 100) {
      onComplete();
    }
  };

  return (
    <div className="task-container">
      <div className="task-header">
        <h2>Place the Idol</h2>
        <button className="btn btn-secondary" onClick={onClose} style={{ padding: '8px' }}>
          <X size={20} />
        </button>
      </div>
      <div className="task-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
        <p>Carefully slide the ancient idol onto the pedestal to avoid triggering traps.</p>
        
        <div style={{ width: '100%', position: 'relative', height: '100px', display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.5)', borderRadius: '12px', padding: '10px' }}>
          <div style={{ position: 'absolute', right: '10px', width: '50px', height: '80px', border: '2px dashed gold', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '24px' }}>🗿</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max="100" 
            value={progress} 
            onChange={handleChange}
            style={{ width: '100%', zIndex: 10, opacity: 0.8 }}
          />
        </div>
      </div>
    </div>
  );
}
