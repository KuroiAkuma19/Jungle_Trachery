import React, { useState, useEffect, useRef } from 'react';

export default function GeneratorTask({ onComplete }) {
  const [fuel, setFuel] = useState(0);
  const [isPressing, setIsPressing] = useState(false);
  const reqRef = useRef();

  useEffect(() => {
    if (isPressing && fuel < 100) {
      reqRef.current = requestAnimationFrame(() => {
        setFuel(prev => Math.min(100, prev + 1));
      });
    } else if (fuel >= 100) {
      setTimeout(onComplete, 500);
    }
    return () => cancelAnimationFrame(reqRef.current);
  }, [isPressing, fuel, onComplete]);

  return (
    <div style={{ width: '400px', height: '400px', background: '#3e2723', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <h3 style={{ color: '#fff', marginBottom: '20px' }}>Refuel Generator</h3>
      
      <div style={{ width: '60px', height: '200px', background: '#000', border: '4px solid #555', borderRadius: '10px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ 
          position: 'absolute', 
          bottom: 0, 
          left: 0, 
          right: 0, 
          height: `${fuel}%`, 
          background: '#ffca28',
          transition: 'height 0.1s linear'
        }} />
      </div>
      
      <button 
        onMouseDown={() => setIsPressing(true)}
        onMouseUp={() => setIsPressing(false)}
        onMouseLeave={() => setIsPressing(false)}
        style={{
          marginTop: '30px',
          width: '100px',
          height: '100px',
          borderRadius: '50%',
          background: isPressing ? '#ff8f00' : '#ffb300',
          border: '4px solid #fff',
          cursor: 'pointer',
          fontSize: '18px',
          fontWeight: 'bold',
          color: '#000'
        }}
      >
        HOLD
      </button>
    </div>
  );
}
