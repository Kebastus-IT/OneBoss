import express from 'express';
import { getLeaderboard } from '../controllers/leaderboardController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.use(auth);
router.get('/:size', getLeaderboard);

export default router;
