# Jungle Treachery

An asymmetrical multiplayer survival game built with React, Phaser, and Socket.io. 
Navigate the treacherous labyrinthine facility in the jungle, complete your tasks, and avoid being hunted by the Monster!

## Features
- **Dynamic 9-Room Map:** Navigate through a complex, asymmetrical jungle map full of tight corridors and distinct rooms like the Ancient Engine and Shaman's Hut.
- **Interactive Tasks:** Complete unique mini-games (e.g. placing idols, polishing crystals).
- **Monster Tunnels:** Fast-travel via hidden tunnels (Vents) to ambush Archaeologists.

## Running Locally
1. Backend:
   ```bash
   cd backend
   npm install
   npm start
   ```
2. Frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Deployment
Frontend: deploy the `frontend` folder to Vercel.

Set these values in Vercel:
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variable: `VITE_BACKEND_URL=https://your-render-service.onrender.com`

Backend: deploy the `backend` folder to Render.

Set these values in Render:
- Start Command: `npm start`
- Environment Variable: `PORT` is handled by Render automatically

The frontend should point to the Render URL and the backend should expose `/` and `/health`.
