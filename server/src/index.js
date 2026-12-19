import { defineRoom, defineServer } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ArenaRoom } from './game/rooms/ArenaRoom.js';
import http from 'node:http';
import app from './app.js';
import connectDB from './config/db.js';

const missing = ['MONGO_URI', 'JWT_SECRET'].filter((name) => !process.env[name]);
if (missing.length) {
    console.error(`Missing env variables: ${missing.join(', ')}. Copy .env.example to .env`);
    process.exit(1);
}

await connectDB();

const port = Number(process.env.PORT) || 3000;

// A plain http server instead of app.listen(): Socket.io will attach to it later.
const server = http.createServer(app);

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Port ${port} is already in use`);
        process.exit(1);
    }
    throw err;
});

const httpServer = createServer(app);
const gameServer = defineServer({
  transport: new WebSocketTransport({ server: httpServer }),
  rooms: { arena: defineRoom(ArenaRoom) },
});
const port = Number(process.env.PORT) || 3000;
await gameServer.listen(port);
console.log(`Server: http://localhost:${port}`);

