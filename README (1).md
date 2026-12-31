# Dragon World Multiplayer Server (starter)

This is an initial Socket.IO server for a room with up to 6 players. It supports:
- Joining a room by room code and player name
- Room player list / ready state
- Basic position updates
- Start-game broadcast

## Run locally
1. Install Node.js 18 or newer.
2. Run `npm install`
3. Run `npm start`
4. Open `http://localhost:3000`

## Important
This is only the server starter. It is not yet connected to the Dragon World HTML game, and it does not yet implement accounts, UID/friends, lobby chat, vehicles, dragon syncing, weapons, or persistent data. Those need client-side game integration and additional backend work.
