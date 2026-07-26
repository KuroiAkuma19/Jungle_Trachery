import React, { useState } from 'react';

export default function VineTask({ onComplete }) {
  const [vines, setVines] = useState([
    { id: 1, cut: false, top: '20%' },
    { id: 2, cut: false, top: '40%' },
    { id: 3, cut: false, top: '60%' },
    { id: 4, cut: false, top: '80%' },
  ]);

  const handleCut = (id) => {
    const updated = vines.map(v => v.id === id ? { ...v, cut: true } : v);
    setVines(updated);
    
    if (updated.every(v => v.cut)) {
      setTimeout(onComplete, 500);
    }
  };

  return (
    <div style={{ width: '400px', height: '400px', background: '#2a4a2a', position: 'relative', overflow: 'hidden' }}>
      <h3 style={{ color: '#fff', textAlign: 'center', margin: '20px' }}>Swipe to Clear Vines</h3>
      
      {vines.map(vine => (
        <div 
          key={vine.id}
          onMouseOver={() => handleCut(vine.id)}
          style={{
            position: 'absolute',
            top: vine.top,
            left: '-10%',
            width: '120%',
            height: '20px',
            background: vine.cut ? 'transparent' : '#1a3a1a',
            borderBottom: vine.cut ? 'none' : '4px solid #0f200f',
            transform: `rotate(${Math.random() * 10 - 5}deg)`,
            cursor: 'crosshair',
            transition: 'opacity 0.2s',
            opacity: vine.cut ? 0 : 1
          }}
        />
      ))}
      
      {vines.every(v => v.cut) && (
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: '#0f0', fontSize: '24px', fontWeight: 'bold' }}>
          Path Cleared!
        </div>
      )}
    </div>
  );
}
