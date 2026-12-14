import express from 'express';
import { createServer } from 'node:http';
import { defineRoom, defineServer } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ArenaRoom } from './game/rooms/ArenaRoom.js';

const app = express();
app.use(express.json());
app.get('/api/health', (req, res) => res.json({ ok: true }));

const httpServer = createServer(app);
const gameServer = defineServer({
  transport: new WebSocketTransport({ server: httpServer }),
  rooms: { arena: defineRoom(ArenaRoom) },
});
const port = Number(process.env.PORT) || 3000;
await gameServer.listen(port);
console.log(`Server: http://localhost:${port}`);

