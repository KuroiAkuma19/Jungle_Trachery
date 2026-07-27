# Jungle Treachery

An asymmetrical multiplayer survival game built with React, Phaser, and Socket.io. 
Navigate the treacherous labyrinthine facility in the jungle, complete your tasks, and avoid being hunted by the Monster!

## Features
- **Dynamic 9-Room Map:** Navigate through a complex, asymmetrical jungle map full of tight corridors and distinct rooms like the Ancient Engine and Shaman's Hut.
- **Interactive Tasks:** Complete unique mini-games (e.g. placing idols, polishing crystals).
- **Monster Tunnels:** Fast-travel via hidden tunnels (Vents) to ambush Archaeologists.

## Running Locally
1. Start the Backend:
   ```bash
   cd backend
   npm install
   npm start
   ```
2. Start the Frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Deploying
Frontend: deploy the `frontend` folder to Vercel with build command `npm run build` and output directory `dist`.

Backend: deploy the `backend` folder to Render with start command `npm start`.

Set `VITE_BACKEND_URL` in Vercel to your Render backend URL, for example `https://your-service.onrender.com`.

## Render Deployment
Deploy the whole app as a single Render web service using the included [render.yaml](render.yaml).
Render should use `backend` as the root directory, run `npm run build:frontend` before start, and then `npm start`.
