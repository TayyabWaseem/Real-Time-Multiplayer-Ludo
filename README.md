# Real-Time Multiplayer Ludo

Real-Time Multiplayer Ludo is a full-stack MERN application for playing Ludo in the browser with live room updates, synchronized turns, and persistent player records. The client renders the board from server snapshots. The server owns the game rules.

Players can create a lobby, wait for other users, start a match, roll dice, move tokens, chat during the game, and review finished matches later. Completed games are saved in MongoDB, and user stats are updated from the final rankings.

## Tech Stack

### Client

- React with TypeScript
- Vite for local development and frontend builds
- React Router for page navigation
- Socket.IO Client for live gameplay events
- Axios for REST API calls
- CSS modules/files for page and component styling

### Server

- Node.js with Express
- TypeScript
- Socket.IO for real-time game rooms
- MongoDB with Mongoose
- dotenv for environment configuration
- nodemon and ts-node for local development

## What The App Includes

- Account signup, login, and profile update screens.
- Protected dashboard routes after authentication.
- Lobby creation through the server instead of client-generated room IDs.
- Real-time game state updates through Socket.IO.
- Server-side validation for turns, dice rolls, token movement, captures, and finishing.
- Automatic bot fallback when a player disconnects during an active match.
- In-game chat and game event logs.
- Match history saved to MongoDB after a game finishes.
- Leaderboard data based on stored user stats.

## Architecture

The project is split into two applications:

```text
PA3/
  client/   React + Vite frontend
  server/   Express + Socket.IO + MongoDB backend
```

The frontend never decides the outcome of a move. It sends player actions to the backend, then re-renders from the latest server snapshot. That keeps the browser UI simple and prevents clients from choosing dice values or moving illegal tokens.

The backend is responsible for the API layer, live room state, rule enforcement, and database writes after a match ends.

- Serve REST endpoints for authentication, user stats, leaderboard data, and match history.
- Validate dice rolls, token moves, captures, turn order, and game completion.
- Maintain active game rooms in memory while a match is being played.
- Persist completed match results to MongoDB and update user coins, wins, and total games.

## Runtime Flow

1. A user signs up or logs in through the React client.
2. The client stores the returned user data locally and opens a Socket.IO connection.
3. When the user starts a new game, the lobby page asks the server to create a room.
4. The server assigns the user to a waiting lobby and broadcasts lobby updates.
5. Once enough players join, the game can start.
6. During the match, clients emit actions such as `game:roll`, `game:move`, and `game:chat`.
7. The server validates each action against the current room state.
8. The server broadcasts a fresh `game:state` snapshot after each valid change.
9. When the match ends, the server writes a `Game` document and updates each user's stats.

## Server Design

The backend entry point is `server/server.ts`. It creates the HTTP server, attaches Socket.IO, connects to MongoDB, and registers the live game event handlers.

Core backend areas:

- `server/app.ts` configures Express middleware and REST routes.
- `server/routes/` maps API endpoints to controller functions.
- `server/controllers/` handles auth, stats, leaderboard, and history requests.
- `server/models/` defines MongoDB schemas for users and completed games.
- `server/game/engine.ts` contains the Ludo rules and validates game actions.
- `server/game/store.ts` keeps live rooms in memory while they are active.
- `server/game/constants.ts` stores board values, turn timers, colors, and rule constants.
- `server/game/types.ts` defines the shared server-side game state and socket payload shapes.

### REST API

The server exposes these main endpoints:

```text
GET  /health
POST /api/auth/signup
POST /api/auth/login
PUT  /api/auth/update
GET  /api/users/stats/:username
GET  /api/users/leaderboard
GET  /api/users/history/:username
```

### Socket.IO Events

The live game is driven through socket events:

```text
room:create    Create a server-assigned lobby
room:join      Join or reconnect to a room
room:leave     Leave a lobby or active match
room:message   Receive room activity messages
lobby:update   Receive waiting-room player state
game:start     Request match start
game:started   Receive match-start confirmation
game:roll      Request a dice roll
game:move      Request a token move
game:chat      Send chat text
game:state     Receive the authoritative match snapshot
game:error     Receive action-specific errors
game:over      Receive final winner and ranking data
```

## Client Design

The frontend entry point is `client/src/App.tsx`. It defines public routes, protected routes, dashboard pages, and game pages.

Important client areas:

- `client/src/socket.ts` creates the shared Socket.IO client.
- `client/src/pages/login.tsx` and `signup.tsx` handle authentication.
- `client/src/pages/home.tsx` loads the logged-in user's latest stats.
- `client/src/pages/lobby.tsx` creates a room and listens for lobby updates.
- `client/src/pages/game.tsx` joins a room, listens for snapshots, and sends game actions.
- `client/src/pages/history.tsx` reads completed games from the server.
- `client/src/pages/leaderboard.tsx` displays ranked user stats.
- `client/src/components/game/` contains the board, turn panel, chat, logs, player list, score panel, and victory overlay.

The game screen keeps one canonical `PublicGameSnapshot` in React state. Board positions, active tokens, current turn labels, recent rolls, chat messages, and rankings are all rendered from that snapshot.

## MongoDB Data

The app uses MongoDB for user accounts and finished game records.

### User

Each user stores:

- `username`
- `password`
- `dob`
- `coins`
- `totalGames`
- `wins`

### Game

Each completed match stores:

- `total_players`
- player usernames, colors, ranks, and coins earned
- final game status
- start and finish timestamps

Live rooms are not stored in MongoDB while the match is running. They live in the server's in-memory room store and are written to the database after completion.

## Local Setup

### Prerequisites

- Node.js and npm
- A running MongoDB database, either local MongoDB or MongoDB Atlas
- Two terminal windows

Create or update `server/config.env` with the backend environment values:

```env
PORT=8000
MONGO_URI=your_mongodb_connection_string
NODE_ENV=development
```

The client expects the backend at `http://localhost:8000`. The backend CORS settings expect Vite at `http://localhost:5173`.

### Terminal 1: Start The Server

From the PA3 root folder:

```bash
cd server
npm install
npm run dev
```

The server starts with `nodemon` and `ts-node`. It connects to MongoDB before listening on the configured port.

### Terminal 2: Start The Client

Open a second terminal from the PA3 root folder:

```bash
cd client
npm install
npm run dev
```

Vite will print the local frontend URL. In the default setup, open:

```text
http://localhost:5173
```

If Vite chooses a different port, use the URL shown in the terminal. For the current server CORS configuration, port `5173` is the expected one.

## Running The App Locally

1. Start the server first so the REST API and Socket.IO endpoint are available.
2. Start the client in the second terminal.
3. Open `http://localhost:5173`.
4. Sign up or log in.
5. Use the dashboard to start a new game lobby.
6. Open another browser session or use another account to join and play.

At least two players are required before a lobby can start a match.

## Useful Scripts

### Server

```bash
npm run dev
npm run build
npm start
```

### Client

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

## Notes For Development

- The server is the source of truth for every game action.
- Dice rolls happen on the server.
- The client only requests actions and renders the resulting snapshot.
- Room state is in memory, so active games reset when the server restarts.
- Finished games are persisted to MongoDB after the server marks the game as finished.
- Socket reconnection reuses a player's slot when the same username joins the same room again.
