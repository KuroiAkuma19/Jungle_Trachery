import React, { useState, useEffect } from 'react';

export default function ScanTask({ onComplete }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(timer);
          setTimeout(onComplete, 500);
          return 100;
        }
        return prev + 1;
      });
    }, 100); // 10 seconds total

    return () => clearInterval(timer);
  }, [onComplete]);

  return (
    <div style={{ width: '400px', height: '400px', background: '#000', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
      <h3 style={{ color: '#0ff', marginBottom: '20px' }}>Scanning Ancient Artifact...</h3>
      
      {/* Scanner visuals */}
      <div style={{ width: '200px', height: '200px', border: '2px solid #0ff', borderRadius: '50%', position: 'relative', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute',
          top: `${progress}%`,
          left: 0,
          right: 0,
          height: '4px',
          background: '#0ff',
          boxShadow: '0 0 10px #0ff'
        }} />
      </div>
      
      <div style={{ color: '#0ff', marginTop: '20px', fontSize: '24px' }}>
        {progress}%
      </div>
    </div>
  );
}
