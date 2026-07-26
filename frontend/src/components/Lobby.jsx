import React from 'react';
import { Play, LogOut, Users } from 'lucide-react';

export default function Lobby({ roomCode, players, playerName }) {
  const me = players.find(p => p.name === playerName);
  const isHost = me?.isHost;

  const handleStart = () => {
    import('../socket').then(({ socket }) => {
      socket.emit('startGame', roomCode);
    });
  };

  return (
    <div className="glass-panel" style={{ maxWidth: '600px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '28px' }}>Waiting Lobby</h2>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>ROOM CODE</div>
          <div className="room-code-display" style={{ marginBottom: 0, padding: '4px 12px', fontSize: '20px' }}>
            {roomCode}
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Users size={20} color="var(--primary)" />
        <span>Players ({players.length}/10)</span>
      </div>

      <div className="player-list">
        {players.map((p, idx) => (
          <div key={p.id} className="player-card">
            <div className="player-avatar">
              {p.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 'bold' }}>{p.name} {p.isHost && '👑'}</div>
            </div>
          </div>
        ))}
        
        {/* Empty slots */}
        {Array.from({ length: Math.max(0, 10 - players.length) }).map((_, i) => (
          <div key={`empty-${i}`} className="player-card" style={{ opacity: 0.3, borderStyle: 'dashed' }}>
            <div className="player-avatar" style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)' }}></div>
            <div>Waiting...</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '16px' }}>
        {isHost ? (
          <button className="btn btn-primary" onClick={handleStart}>
            <Play size={20} />
            Start Game
          </button>
        ) : (
          <div style={{ padding: '16px', textAlign: 'center', width: '100%', color: 'var(--text-muted)' }}>
            Waiting for host to start...
          </div>
        )}
        
        <button className="btn btn-secondary" style={{ width: 'auto', padding: '16px 24px' }} onClick={() => window.location.reload()}>
          <LogOut size={20} />
        </button>
      </div>
    </div>
  );
}
