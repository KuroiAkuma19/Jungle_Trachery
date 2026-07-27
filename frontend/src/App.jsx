import React, { useState, useEffect } from 'react';
import { socket } from './socket';
import MainMenu from './components/MainMenu';
import Lobby from './components/Lobby';
import Game from './components/Game';
import './App.css';

function App() {
  const [gameState, setGameState] = useState('MENU'); 
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    socket.connect();

    const handleConnectError = () => {
      console.error('Unable to connect to the backend. Check VITE_BACKEND_URL on Vercel.');
      alert('Backend connection failed. Set VITE_BACKEND_URL on Vercel to your Render URL and redeploy.');
    };

    socket.on('roomUpdate', (data) => {
      setPlayers(data.players);
    });

    socket.on('gameStarted', (data) => {
      setPlayers(data.players);
      setGameState('PLAYING');
    });

    socket.on('connect_error', handleConnectError);

    return () => {
      socket.off('roomUpdate');
      socket.off('gameStarted');
      socket.off('connect_error', handleConnectError);
      socket.disconnect();
    };
  }, []);

  const handleCreateRoom = (name, isPublic) => {
    socket.emit('createRoom', { name, isPublic }, (response) => {
      if (response.success) {
        setPlayerName(name);
        setRoomCode(response.roomCode);
        setGameState('LOBBY');
        
        socket.emit('getRoomInfo', response.roomCode, (info) => {
          setPlayers(info.players);
        });
      }
    });
  };

  const handleJoinRoom = (name, code) => {
    socket.emit('joinRoom', { name, roomCode: code }, (response) => {
      if (response.success) {
        setPlayerName(name);
        setRoomCode(response.roomCode);
        setGameState('LOBBY');
        socket.emit('getRoomInfo', response.roomCode, (info) => {
          setPlayers(info.players);
        });
      } else {
        alert(response.message);
      }
    });
  };

  return (
    <div className="app-container">
      {gameState === 'MENU' && (
        <MainMenu 
          onCreateRoom={handleCreateRoom} 
          onJoinRoom={handleJoinRoom} 
        />
      )}
      {gameState === 'LOBBY' && (
        <Lobby 
          roomCode={roomCode} 
          players={players} 
          playerName={playerName}
        />
      )}
      {gameState === 'PLAYING' && (
        <Game
          roomCode={roomCode}
          players={players}
          playerName={playerName}
        />
      )}
    </div>
  );
}

export default App;
