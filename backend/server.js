const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// In-memory state
// rooms = { roomCode: { isPublic: boolean, players: [{ id, name, role, x, y, isDead }], state: 'LOBBY' | 'PLAYING' } }
const rooms = {};

app.get('/', (req, res) => {
  res.send('Jungle Treachery backend is running');
});

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

// Helper to generate a 4-6 letter code
function generateRoomCode() {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let result = '';
  for (let i = 0; i < 5; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
}

app.get('/api/public-rooms', (req, res) => {
  const publicRooms = Object.keys(rooms)
    .filter((code) => rooms[code].isPublic && rooms[code].state === 'LOBBY' && rooms[code].players.length < 10)
    .map((code) => ({
      code,
      playerCount: rooms[code].players.length,
    }));
  res.json(publicRooms);
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on('createRoom', ({ name, isPublic }, callback) => {
    const roomCode = generateRoomCode();
    rooms[roomCode] = {
      isPublic,
      state: 'LOBBY',
      players: [{ id: socket.id, name, role: null, x: 0, y: 0, isDead: false, isHost: true }],
    };
    socket.join(roomCode);
    callback({ success: true, roomCode });
    console.log(`Room ${roomCode} created by ${name}`);
  });

  socket.on('joinRoom', ({ name, roomCode }, callback) => {
    roomCode = roomCode.toUpperCase();
    if (!rooms[roomCode]) {
      return callback({ success: false, message: 'Room not found' });
    }
    if (rooms[roomCode].state !== 'LOBBY') {
      return callback({ success: false, message: 'Game already in progress' });
    }
    if (rooms[roomCode].players.length >= 10) {
      return callback({ success: false, message: 'Room is full' });
    }

    rooms[roomCode].players.push({ id: socket.id, name, role: null, x: 0, y: 0, isDead: false, isHost: false });
    socket.join(roomCode);
    callback({ success: true, roomCode });
    
    // Notify others in room
    io.to(roomCode).emit('roomUpdate', { players: rooms[roomCode].players });
    console.log(`${name} joined room ${roomCode}`);
  });

  socket.on('getRoomInfo', (roomCode, callback) => {
    if (rooms[roomCode]) {
      callback({ players: rooms[roomCode].players });
    } else {
      callback({ players: [] });
    }
  });

  socket.on('startGame', (roomCode) => {
    const room = rooms[roomCode];
    if (room && room.state === 'LOBBY') {
      const playerIndex = room.players.findIndex(p => p.id === socket.id);
      if (playerIndex !== -1 && room.players[playerIndex].isHost) {
        room.state = 'PLAYING';
        
        // Assign roles (1 Impostor, rest Crewmates)
        // If testing alone, give a 50/50 chance to be Crewmate to allow testing tasks.
        const impostorIndex = room.players.length === 1 
          ? (Math.random() > 0.5 ? 0 : -1) 
          : Math.floor(Math.random() * room.players.length);
        
        room.players.forEach((p, idx) => {
          p.role = (idx === impostorIndex) ? 'MONSTER' : 'ARCHAEOLOGIST';
          // Initial spawn positions (Base Camp center is x:2000, y:2000)
          p.x = 1950 + (idx * 40);
          p.y = 2000;
          // Assign tasks
          p.tasks = [];
          if (p.role === 'ARCHAEOLOGIST') {
            const allTasks = ['runes', 'vines', 'fuel', 'scan', 'idol', 'crystal', 'map'];
            // shuffle and pick 6
            const shuffled = allTasks.sort(() => 0.5 - Math.random());
            p.tasks = shuffled.slice(0, 6).map(id => ({ id, completed: false }));
          }
        });

        // Setup Task Tracking (6 tasks per crewmate)
        const numCrewmates = room.players.filter(p => p.role === 'ARCHAEOLOGIST').length;
        room.totalTasks = numCrewmates * 6;
        room.completedTasks = 0;

        io.to(roomCode).emit('gameStarted', { players: room.players, totalTasks: room.totalTasks });
        console.log(`Game started in room ${roomCode}`);
      }
    }
  });

  socket.on('playerMoved', ({ roomCode, x, y, flipX }) => {
    const room = rooms[roomCode];
    if (room && room.state === 'PLAYING') {
      const player = room.players.find(p => p.id === socket.id);
      if (player) {
        player.x = x;
        player.y = y;
        // Broadcast to everyone else in the room
        socket.to(roomCode).emit('playerMoved', { id: socket.id, x, y, flipX });
      }
    }
  });

  socket.on('taskCompleted', ({ roomCode, taskId }) => {
    const room = rooms[roomCode];
    if (room && room.state === 'PLAYING') {
      room.completedTasks += 1;
      const progress = room.completedTasks / room.totalTasks;
      
      io.to(roomCode).emit('taskProgressUpdate', { progress, completed: room.completedTasks, total: room.totalTasks });
      
      if (room.completedTasks >= room.totalTasks) {
        io.to(roomCode).emit('gameOver', { winner: 'ARCHAEOLOGISTS', reason: 'Task Victory' });
        room.state = 'LOBBY';
      }
    }
  });

  socket.on('killPlayer', ({ roomCode, targetId }) => {
    const room = rooms[roomCode];
    if (room && room.state === 'PLAYING') {
      const killer = room.players.find(p => p.id === socket.id);
      const target = room.players.find(p => p.id === targetId);
      
      if (killer && killer.role === 'MONSTER' && target && target.role === 'ARCHAEOLOGIST' && !target.isDead) {
        
        // Cooldown check (10 seconds)
        const now = Date.now();
        if (killer.lastKillTime && (now - killer.lastKillTime < 10000)) {
          return; // Too soon
        }

        killer.lastKillTime = now;
        target.isDead = true;

        io.to(roomCode).emit('playerKilled', { targetId, killerId: socket.id, x: target.x, y: target.y });

        // Check Impostor win condition (Living Crewmates <= Living Impostors)
        const livingCrewmates = room.players.filter(p => p.role === 'ARCHAEOLOGIST' && !p.isDead).length;
        const livingImpostors = room.players.filter(p => p.role === 'MONSTER' && !p.isDead).length;

        if (livingCrewmates <= livingImpostors) {
          io.to(roomCode).emit('gameOver', { winner: 'MONSTER', reason: 'Archaeologists Eliminated' });
          room.state = 'LOBBY';
        }
      }
    }
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    // Remove player from any rooms they were in
    for (const roomCode in rooms) {
      const room = rooms[roomCode];
      const playerIndex = room.players.findIndex(p => p.id === socket.id);
      if (playerIndex !== -1) {
        const wasHost = room.players[playerIndex].isHost;
        room.players.splice(playerIndex, 1);
        
        if (room.players.length === 0) {
          delete rooms[roomCode]; // Clean up empty room
        } else {
          if (wasHost) {
            room.players[0].isHost = true; // Assign new host
          }
          io.to(roomCode).emit('roomUpdate', { players: room.players });
        }
        break; // Assume a socket is only in one room at a time
      }
    }
  });
});

const PORT = process.env.PORT || 3005;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server running on port ${PORT}`);
});

// Export the Express API for Vercel
module.exports = app;
