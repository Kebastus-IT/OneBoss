import express from 'express';
import helmet from 'helmet';
import logger from 'morgan';
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth.js';
import lobbiesRouter from './routes/lobbies.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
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

app.use((req, res) => res.status(404).json({ error: 'Not Found' }));
app.use(errorHandler);

export default app;
