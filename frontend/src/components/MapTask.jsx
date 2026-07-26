import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function MapTask({ onComplete, onClose }) {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 5;
  const [failed, setFailed] = useState(false);

  const handleClick = (num) => {
    if (num === currentStep) {
      if (num === totalSteps) {
        onComplete();
      } else {
        setCurrentStep(num + 1);
      }
    } else {
      setFailed(true);
      setTimeout(() => {
        setFailed(false);
        setCurrentStep(1);
      }, 500);
    }
  };

  const pieces = [
    { id: 3, top: '20%', left: '10%' },
    { id: 1, top: '50%', left: '40%' },
    { id: 5, top: '10%', left: '70%' },
    { id: 2, top: '70%', left: '15%' },
    { id: 4, top: '80%', left: '75%' }
  ];

  return (
    <div className="task-container">
      <div className="task-header">
        <h2>Decipher the Map</h2>
        <button className="btn btn-secondary" onClick={onClose} style={{ padding: '8px' }}>
          <X size={20} />
        </button>
      </div>
      <div className="task-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
        <p>Click the map fragments in numerical order (1 to 5).</p>
        
        <div style={{ 
          position: 'relative', 
          width: '100%', 
          height: '250px', 
          background: 'rgba(0,0,0,0.3)', 
          borderRadius: '12px',
          border: failed ? '2px solid red' : '2px solid transparent'
        }}>
          {pieces.map(p => (
            <button
              key={p.id}
              onClick={() => handleClick(p.id)}
              disabled={p.id < currentStep}
              style={{
                position: 'absolute',
                top: p.top,
                left: p.left,
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                background: p.id < currentStep ? 'rgba(0, 255, 0, 0.5)' : '#444',
                color: '#fff',
                fontSize: '20px',
                fontWeight: 'bold',
                border: '2px solid #666',
                cursor: 'pointer'
              }}
            >
              {p.id}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
