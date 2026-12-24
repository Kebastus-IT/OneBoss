import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { createLobby, joinLobby, listLobbies, myLobby } from '../controllers/lobbyController.js';
import auth from '../middleware/auth.js';
import validate from '../middleware/validation.js';
import { normalizeCode } from '../models/Lobby.js';

const router = express.Router();

// Every lobby request needs a signed-in player
router.use(auth);

// Room codes are short: this keeps anyone from trying them one after another
const joinLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    message: { error: 'Too many requests, please try again later' },
});

// The same rules as the New Room window
const createSchema = z.object({
    name: z.string().trim().min(1).max(30),
    maxPlayers: z.number().int().min(1).max(4),
    listed: z.boolean(),
});

const joinSchema = z.union([
    // "#k7q m2x" is read as K7QM2X; a code of the wrong shape is simply not found
    z.object({ code: z.string().max(32).transform(normalizeCode).pipe(z.string().min(1)) }),
    z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }),
]);

router.get('/', listLobbies);
router.post('/', validate(createSchema), createLobby);
router.post('/join', joinLimiter, validate(joinSchema), joinLobby);
router.get('/mine', myLobby);

export default router;
