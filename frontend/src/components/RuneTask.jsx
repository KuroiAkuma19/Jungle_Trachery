import React, { useState } from 'react';

export default function RuneTask({ onComplete }) {
  const [connections, setConnections] = useState([]);
  const [activeDrag, setActiveDrag] = useState(null);

  const runes = [
    { id: '1', color: '#ff0000', symbol: '❂' },
    { id: '2', color: '#00ff00', symbol: '✧' },
    { id: '3', color: '#0000ff', symbol: '⎈' },
    { id: '4', color: '#ffff00', symbol: '☥' },
  ];

  // Randomize right side
  const [rightRunes] = useState([...runes].sort(() => Math.random() - 0.5));

  const handleStart = (rune) => {
    if (!connections.find(c => c.start === rune.id)) {
      setActiveDrag(rune.id);
    }
  };

  const handleEnd = (rune) => {
    if (activeDrag && activeDrag === rune.id) {
      const newConns = [...connections, { start: activeDrag, end: rune.id }];
      setConnections(newConns);
      setActiveDrag(null);
      if (newConns.length === runes.length) {
        setTimeout(onComplete, 500);
      }
    } else {
      setActiveDrag(null);
    }
  };

  return (
    <div style={{ width: '600px', height: '400px', background: '#1a1a2e', padding: '20px', position: 'relative' }}>
      <h3 style={{ color: '#fff', textAlign: 'center', marginBottom: '20px' }}>Connect the Ancient Runes</h3>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', height: '300px' }}>
        {/* Left Side */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {runes.map(rune => (
            <div 
              key={`l-${rune.id}`}
              style={{
                width: '60px', height: '60px', borderRadius: '50%', background: rune.color,
                display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '32px',
                cursor: 'pointer', boxShadow: activeDrag === rune.id ? `0 0 20px ${rune.color}` : 'none',
                opacity: connections.find(c => c.start === rune.id) ? 0.5 : 1
              }}
              onMouseDown={() => handleStart(rune)}
            >
              {rune.symbol}
            </div>
          ))}
        </div>

        {/* Right Side */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {rightRunes.map(rune => (
            <div 
              key={`r-${rune.id}`}
              style={{
                width: '60px', height: '60px', borderRadius: '50%', background: '#333',
                display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '32px', color: rune.color,
                border: `4px solid ${rune.color}`, cursor: 'pointer',
                opacity: connections.find(c => c.end === rune.id) ? 0.5 : 1
              }}
              onMouseUp={() => handleEnd(rune)}
            >
              {rune.symbol}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
