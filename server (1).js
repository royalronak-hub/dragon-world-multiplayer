const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
app.get("/", (_req, res) => {
  res.send("Dragon World multiplayer server is running!");
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

const MAX_PLAYERS = 6;
const rooms = new Map();

function getRoom(roomCode) {
  if (!rooms.has(roomCode)) rooms.set(roomCode, { players: new Map(), started: false });
  return rooms.get(roomCode);
}

function publicPlayers(room) {
  return [...room.players.values()].map(p => ({
    id: p.id, name: p.name, x: p.x, y: p.y, z: p.z, ready: p.ready
  }));
}

io.on("connection", socket => {
  socket.on("joinRoom", ({ roomCode, playerName } = {}, callback = () => {}) => {
    roomCode = String(roomCode || "DRAGON1").trim().toUpperCase().slice(0, 16);
    playerName = String(playerName || "Player").trim().slice(0, 20);
    const room = getRoom(roomCode);

    if (room.players.size >= MAX_PLAYERS && !room.players.has(socket.id)) {
      return callback({ ok: false, message: "Room full (maximum 6 players)." });
    }

    for (const [oldRoomCode, oldRoom] of rooms) {
      if (oldRoom.players.has(socket.id)) {
        oldRoom.players.delete(socket.id);
        socket.leave(oldRoomCode);
        io.to(oldRoomCode).emit("playersUpdate", publicPlayers(oldRoom));
      }
    }

    const player = { id: socket.id, name: playerName, x: 0, y: 0, z: 0, ready: false };
    room.players.set(socket.id, player);
    socket.join(roomCode);
    socket.data.roomCode = roomCode;
    callback({ ok: true, roomCode, playerId: socket.id, players: publicPlayers(room) });
    io.to(roomCode).emit("playersUpdate", publicPlayers(room));
  });

  socket.on("move", position => {
    const roomCode = socket.data.roomCode;
    const room = rooms.get(roomCode);
    const player = room && room.players.get(socket.id);
    if (!player || !position) return;
    player.x = Number(position.x) || 0;
    player.y = Number(position.y) || 0;
    player.z = Number(position.z) || 0;
    socket.to(roomCode).emit("playerMoved", {
      id: socket.id, x: player.x, y: player.y, z: player.z
    });
  });

  socket.on("setReady", ready => {
    const room = rooms.get(socket.data.roomCode);
    const player = room && room.players.get(socket.id);
    if (!player) return;
    player.ready = !!ready;
    io.to(socket.data.roomCode).emit("playersUpdate", publicPlayers(room));
  });

  socket.on("startGame", () => {
    const roomCode = socket.data.roomCode;
    const room = rooms.get(roomCode);
    if (!room || !room.players.has(socket.id)) return;
    room.started = true;
    io.to(roomCode).emit("gameStarted", { roomCode, players: publicPlayers(room) });
  });

  socket.on("disconnect", () => {
    const roomCode = socket.data.roomCode;
    const room = rooms.get(roomCode);
    if (!room) return;
    room.players.delete(socket.id);
    io.to(roomCode).emit("playersUpdate", publicPlayers(room));
    if (room.players.size === 0) rooms.delete(roomCode);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Dragon World server listening on ${PORT}`));
