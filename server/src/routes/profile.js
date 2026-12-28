import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { deleteAccount, getMatches, getProfile } from '../controllers/profileController.js';
import auth from '../middleware/auth.js';
import validate from '../middleware/validation.js';

const router = express.Router();

// The signed-in player's own profile only
router.use(auth);

// Deleting asks for the password: this keeps anyone from guessing it here
const deleteLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: { error: 'Too many requests, please try again later' },
});

const deleteSchema = z.object({
    password: z.string().min(1).max(100),
});

router.get('/', getProfile);
router.get('/matches', getMatches);
router.delete('/', deleteLimiter, validate(deleteSchema), deleteAccount);

export default router;
