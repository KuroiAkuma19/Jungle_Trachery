import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Play } from 'lucide-react';

export default function MainMenu({ onCreateRoom, onJoinRoom }) {
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [view, setView] = useState('MAIN'); // MAIN, JOIN

  const [publicRooms, setPublicRooms] = useState([]);

  useEffect(() => {
    if (view === 'PUBLIC') {
      const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3005';
      fetch(`${BACKEND_URL}/api/public-rooms`)
        .then(res => res.json())
        .then(data => setPublicRooms(data))
        .catch(err => console.error(err));
    }
  }, [view]);

  const handleCreateClick = () => {
    if (!name.trim()) return alert('Please enter a name');
    onCreateRoom(name, true); // true for public room
  };

  const handleJoinSubmit = () => {
    if (!name.trim()) return alert('Please enter a name');
    if (!roomCode.trim()) return alert('Please enter a room code');
    onJoinRoom(name, roomCode);
  };

  return (
    <div className="glass-panel">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '20px' }}>
        <h1 className="title" style={{ margin: 0 }}>Jungle Treachery</h1>
      </div>
      
      {view === 'MAIN' && (
        <div className="menu-options">
          <input
            className="input-field"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={12}
          />
          
          <button className="btn btn-primary" onClick={handleCreateClick}>
            <Play size={20} />
            Create Public Game
          </button>
          
          <button className="btn btn-secondary" onClick={() => setView('JOIN')}>
            <UserPlus size={20} />
            Join Private Game
          </button>

          <button className="btn btn-secondary" onClick={() => setView('PUBLIC')}>
            <Users size={20} />
            Public Games
          </button>
        </div>
      )}

      {view === 'JOIN' && (
        <div className="menu-options">
          <input
            className="input-field"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={12}
          />
          <input
            className="input-field"
            placeholder="Enter Room Code"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            maxLength={5}
            style={{ textTransform: 'uppercase', letterSpacing: '2px' }}
          />
          
          <button className="btn btn-primary" onClick={handleJoinSubmit}>
            <Users size={20} />
            Join Room
          </button>
          
          <button className="btn btn-secondary" onClick={() => setView('MAIN')}>
            Back
          </button>
        </div>
      )}

      {view === 'PUBLIC' && (
        <div className="menu-options">
          <input
            className="input-field"
            placeholder="Enter your name to join"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={12}
          />
          <h3 style={{ marginBottom: '16px' }}>Public Rooms</h3>
          {publicRooms.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>No public rooms found.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px', maxHeight: '200px', overflowY: 'auto' }}>
              {publicRooms.map(room => (
                <div key={room.code} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', cursor: 'pointer' }} onClick={() => { setRoomCode(room.code); onJoinRoom(name, room.code); }}>
                  <span>Room: <strong>{room.code}</strong></span>
                  <span>{room.playerCount}/10</span>
                </div>
              ))}
            </div>
          )}
          
          <button className="btn btn-secondary" onClick={() => setView('MAIN')}>
            Back
          </button>
        </div>
      )}
    </div>
  );
}
