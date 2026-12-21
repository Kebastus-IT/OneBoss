import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export default async function auth(req, res, next) {
    const token = req.cookies.token;
    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    // Outside the try: if the database fails, that is a 500, not "you are logged out"
    const user = await User.findById(payload.userId);
    if (!user) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    req.user = user.toPublic();
    next();
}
