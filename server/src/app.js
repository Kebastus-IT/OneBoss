import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import logger from 'morgan';
import cookieParser from 'cookie-parser';
import { HEROES } from './game/heroes.js';
import authRouter from './routes/auth.js';
import leaderboardsRouter from './routes/leaderboards.js';
import lobbiesRouter from './routes/lobbies.js';
import profileRouter from './routes/profile.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();
app.set('trust proxy', 1);

// Phaser loads sprite sheets through temporary blob URLs.
app.use(helmet({
    contentSecurityPolicy: {
        directives: { imgSrc: ["'self'", 'data:', 'blob:'] },
    },
}));
app.use(logger('dev'));
app.use(express.json());
app.use(cookieParser());

// Colyseus (src/index.js) puts CORS headers on every response, letting any site read it with cookies.
// Only the matchmaking needs them: our own pages reach /api from the same address.
const CORS_HEADERS = ['Access-Control-Allow-Origin', 'Access-Control-Allow-Credentials', 'Access-Control-Allow-Headers', 'Access-Control-Allow-Methods', 'Access-Control-Max-Age'];
app.use('/api', (req, res, next) => {
    for (const name of CORS_HEADERS) res.removeHeader(name);
    next();
});

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRouter);
app.use('/api/lobbies', lobbiesRouter);
app.use('/api/profile', profileRouter);
app.use('/api/leaderboards', leaderboardsRouter);
// The heroes and their numbers (game/heroes.js): the same for everyone, no sign-in needed
app.get('/api/heroes', (req, res) => res.json({ heroes: Object.values(HEROES) }));

if (process.env.NODE_ENV === 'production') {
    const clientDist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
    app.use(express.static(clientDist));

    // Direct visits to React routes (including invite links) need the app shell.
    app.get('/{*path}', (req, res, next) => {
        if (/^\/(api|matchmake)(\/|$)/i.test(req.path) || extname(req.path) || !req.accepts('html')) {
            return next();
        }
        res.sendFile('index.html', { root: clientDist });
    });
}

app.use((req, res) => res.status(404).json({ error: 'Not Found' }));
app.use(errorHandler);

export default app;
