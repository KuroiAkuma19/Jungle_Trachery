import React, { useState, useEffect, useRef } from 'react';
import Phaser from 'phaser';
import GameScene from '../game/GameScene';
import { socket } from '../socket';
import RuneTask from './RuneTask';
import VineTask from './VineTask';
import GeneratorTask from './GeneratorTask';
import ScanTask from './ScanTask';
import IdolTask from './IdolTask';
import CrystalTask from './CrystalTask';
import MapTask from './MapTask';

export default function Game({ roomCode, players, playerName }) {
  const gameRef = useRef(null);
  const [nearbyTask, setNearbyTask] = useState(null);
  const [nearbyVent, setNearbyVent] = useState(null);
  const [showVentMenu, setShowVentMenu] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [completedTasks, setCompletedTasks] = useState([]);
  const [globalTaskProgress, setGlobalTaskProgress] = useState(0);
  const [killTarget, setKillTarget] = useState(null);
  const [killCooldown, setKillCooldown] = useState(10); // Start with 10s cooldown
  
  const me = players.find(p => p.name === playerName);

  useEffect(() => {
    const config = {
      type: Phaser.AUTO,
      parent: 'phaser-container',
      width: window.innerWidth,
      height: window.innerHeight,
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { y: 0 },
          debug: false
        }
      },
      scene: [GameScene],
      backgroundColor: '#0a0c10'
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    game.scene.start('GameScene', { roomCode, players, me, socket });

    const handleResize = () => {
      game.scale.resize(window.innerWidth, window.innerHeight);
    };

    const handleTaskProximity = (e) => {
      setNearbyTask(e.detail);
    };

    const handleKillProximity = (e) => {
      setKillTarget(e.detail);
    };

    const handleVentProximity = (e) => {
      setNearbyVent(e.detail);
    };

    const handleProgress = (data) => {
      setGlobalTaskProgress(data.progress);
    };

    const handleGameOver = (data) => {
      alert(`Game Over! ${data.winner} won by ${data.reason}`);
      window.location.reload(); // Simple reset for now
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('taskProximity', handleTaskProximity);
    window.addEventListener('killProximity', handleKillProximity);
    window.addEventListener('ventProximity', handleVentProximity);
    socket.on('taskProgressUpdate', handleProgress);
    socket.on('gameOver', handleGameOver);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('taskProximity', handleTaskProximity);
      window.removeEventListener('killProximity', handleKillProximity);
      window.removeEventListener('ventProximity', handleVentProximity);
      socket.off('taskProgressUpdate', handleProgress);
      socket.off('gameOver', handleGameOver);
      game.destroy(true);
    };
  }, []);

  const handleUseTask = () => {
    if (nearbyTask && !completedTasks.includes(nearbyTask)) {
      setActiveTask(nearbyTask);
      // Disable phaser input when task is open
      if (gameRef.current && gameRef.current.scene.scenes[0]) {
        gameRef.current.scene.scenes[0].input.keyboard.enabled = false;
      }
    }
  };

  const handleCloseTask = () => {
    setActiveTask(null);
    if (gameRef.current && gameRef.current.scene.scenes[0]) {
      gameRef.current.scene.scenes[0].input.keyboard.enabled = true;
    }
  };

  const handleTaskComplete = () => {
    setCompletedTasks([...completedTasks, activeTask]);
    socket.emit('taskCompleted', { roomCode, taskId: activeTask });
    handleCloseTask();
  };

  const handleKill = () => {
    if (killTarget && killCooldown === 0) {
      socket.emit('killPlayer', { roomCode, targetId: killTarget });
      setKillCooldown(10); // 10 second cooldown
    }
  };

  const handleTunnel = () => {
    if (nearbyVent && nearbyVent.destinations && nearbyVent.destinations.length > 0) {
      setShowVentMenu(true);
    }
  };

  const executeVentTravel = (destId) => {
    if (gameRef.current && gameRef.current.scene.scenes[0]) {
      gameRef.current.scene.scenes[0].useVent(destId);
    }
    setShowVentMenu(false);
  };

  // Cooldown timer
  useEffect(() => {
    let timer = null;
    if (killCooldown > 0) {
      timer = setInterval(() => {
        setKillCooldown(prev => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [killCooldown]);

  const canUseTask = nearbyTask && !activeTask && me?.role === 'ARCHAEOLOGIST' && !completedTasks.includes(nearbyTask);
  const canKill = killTarget && me?.role === 'MONSTER';
  const canTunnel = nearbyVent && me?.role === 'MONSTER';

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div id="phaser-container" style={{ width: '100%', height: '100%' }}></div>
      
      {/* UI Overlay */}
      <div style={{ 
        position: 'absolute', 
        top: 20, 
        left: 20, 
        color: 'white', 
        textShadow: '1px 1px 2px black',
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ margin: 0, color: me?.role === 'MONSTER' ? 'var(--danger)' : 'var(--primary)', fontSize: '32px' }}>
            {me?.role === 'MONSTER' ? 'MONSTER' : 'ARCHAEOLOGIST'}
          </h2>
          <p style={{ margin: 0, fontSize: '18px', opacity: 0.8 }}>Room: {roomCode}</p>
        </div>

        {/* Global Task Progress Bar */}
        <div style={{ width: '300px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold' }}>Total Tasks Completed</span>
          </div>
          <div style={{ width: '100%', height: '12px', background: 'rgba(0,0,0,0.5)', border: '2px solid #555', borderRadius: '6px', overflow: 'hidden' }}>
            <div style={{ 
              width: `${globalTaskProgress * 100}%`, 
              height: '100%', 
              background: '#66bb6a',
              transition: 'width 0.5s ease'
            }} />
          </div>
        </div>
      </div>

      {/* USE Button */}
      {canUseTask && (
        <button 
          className="btn btn-primary"
          style={{ 
            position: 'absolute', 
            bottom: 40, 
            right: 40, 
            width: '120px', 
            height: '120px', 
            borderRadius: '50%',
            fontSize: '24px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
          }}
          onClick={handleUseTask}
        >
          USE
        </button>
      )}

      {/* KILL Button */}
      {me?.role === 'MONSTER' && (
        <button 
          className="btn btn-danger"
          disabled={killCooldown > 0 || !killTarget}
          style={{ 
            position: 'absolute', 
            bottom: 40, 
            right: 40, 
            width: '120px', 
            height: '120px', 
            borderRadius: '50%',
            fontSize: '24px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
            opacity: (killCooldown > 0 || !killTarget) ? 0.5 : 1
          }}
          onClick={handleKill}
        >
          {killCooldown > 0 ? killCooldown : 'KILL'}
        </button>
      )}

      {/* TUNNEL Button */}
      {canTunnel && (
        <button 
          className="btn btn-secondary"
          style={{ 
            position: 'absolute', 
            bottom: 180, 
            right: 40, 
            width: '100px', 
            height: '100px', 
            borderRadius: '50%',
            fontSize: '20px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
          }}
          onClick={handleTunnel}
        >
          TUNNEL
        </button>
      )}

      {/* Task Modal Overlay */}
      {activeTask && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div className="glass-panel" style={{ width: '80%', height: '80%', maxWidth: '800px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '32px', textTransform: 'capitalize' }}>Task: {activeTask}</h2>
              <button className="btn btn-secondary" style={{ width: 'auto', padding: '10px 20px' }} onClick={handleCloseTask}>Close</button>
            </div>
            
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'rgba(0,0,0,0.5)', borderRadius: '12px', overflow: 'hidden' }}>
              {activeTask === 'runes' && <RuneTask onComplete={handleTaskComplete} onClose={handleCloseTask} />}
              {activeTask === 'vines' && <VineTask onComplete={handleTaskComplete} onClose={handleCloseTask} />}
              {activeTask === 'fuel' && <GeneratorTask onComplete={handleTaskComplete} onClose={handleCloseTask} />}
              {activeTask === 'scan' && <ScanTask onComplete={handleTaskComplete} onClose={handleCloseTask} />}
              {activeTask === 'idol' && <IdolTask onComplete={handleTaskComplete} onClose={handleCloseTask} />}
              {activeTask === 'crystal' && <CrystalTask onComplete={handleTaskComplete} onClose={handleCloseTask} />}
              {activeTask === 'map' && <MapTask onComplete={handleTaskComplete} onClose={handleCloseTask} />}
            </div>
          </div>
        </div>
      )}

      {/* Vent Selection Menu Overlay */}
      {showVentMenu && nearbyVent && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, width: '100%', height: '100%',
          backgroundColor: 'rgba(0,0,0,0.8)',
          display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
          zIndex: 1000
        }}>
          <h2 style={{ color: 'white', marginBottom: '20px' }}>Travel to...</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {nearbyVent.destinations.map(dest => (
              <button 
                key={dest.id}
                className="btn btn-primary"
                style={{ fontSize: '24px', padding: '15px 30px', minWidth: '250px' }}
                onClick={() => executeVentTravel(dest.id)}
              >
                {dest.name}
              </button>
            ))}
          </div>
          
          <button 
            className="btn btn-danger"
            style={{ position: 'absolute', top: 20, right: 20 }}
            onClick={() => setShowVentMenu(false)}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
