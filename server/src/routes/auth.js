import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { register, login, checkUser, logout } from '../controllers/authController.js';
import auth from '../middleware/auth.js';
import validate from '../middleware/validation.js';

const router = express.Router();

// Only on register and login: /me is called on every page load and must not hit the limit
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    message: { error: 'Too many requests, please try again later' },
});

const registerSchema = z.object({
    username: z.string().trim().min(3).max(30),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    password: z.string().min(6).max(30),
});

const loginSchema = z.object({
    username: z.string().trim(),
    password: z.string(),
    // "Remember me" tick: false = stay signed in only until the browser is closed
    remember: z.boolean().default(true),
});

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.get('/me', auth, checkUser);
router.post('/logout', logout);

export default router;
