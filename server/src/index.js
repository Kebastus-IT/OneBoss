import http from 'node:http';
import { defineRoom, defineServer } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import app from './app.js';
import connectDB from './config/db.js';
import { ArenaRoom } from './game/rooms/ArenaRoom.js';

const missing = ['MONGO_URI', 'JWT_SECRET'].filter((name) => !process.env[name]);
if (missing.length) {
    console.error(`Missing env variables: ${missing.join(', ')}. Copy .env.example to .env`);
    process.exit(1);
}

await connectDB();

const port = Number(process.env.PORT) || 3000;

// One server for both: Express answers /api, Colyseus takes the game's
// WebSocket connections and its /matchmake requests, and hands the rest to Express.
const server = http.createServer(app);

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Port ${port} is already in use`);
        process.exit(1);
    }
    throw err;
});

const gameServer = defineServer({
    transport: new WebSocketTransport({ server }),
    rooms: { arena: defineRoom(ArenaRoom) },
});

await gameServer.listen(port);
console.log(`Server: http://localhost:${port}`);
