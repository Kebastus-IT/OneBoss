import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const cookieOptions = {
    httpOnly: true,
    // Locally there is no HTTPS, so the secure flag is only on in production
    secure: process.env.NODE_ENV === 'production',
    // Client and server are one site (Vite proxy in dev), so 'lax' is enough and blocks CSRF
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
};

export async function register(req, res) {
    const { username, email, password } = req.body;

    const existing = await User.findOne({ $or: [{ username }, { email }] });
    if (existing) {
        return res.status(409).json(takenError(existing.username === username ? 'username' : 'email'));
    }

    const passwordHash = await argon2.hash(password);
    let user;
    try {
        user = await User.create({ username, email, passwordHash });
    } catch (err) {
        // Two requests with the same name at once: both pass the check above,
        // and the unique index rejects the second one with code 11000
        if (err.code === 11000) {
            return res.status(409).json(takenError(Object.keys(err.keyPattern)[0]));
        }
        throw err;
    }

    setAuthCookie(res, user.id);
    return res.status(201).json(user.toPublic());
}

export async function login(req, res) {
    const { username, password, remember } = req.body;
    const user = await User.findOne({ username }).select('+passwordHash');
    if (!user || !(await argon2.verify(user.passwordHash, password))) {
        return res.status(401).json({ error: 'Invalid username or password' });
    }

    setAuthCookie(res, user.id, remember);
    return res.status(200).json(user.toPublic());
}

// The auth middleware has already loaded the user into req.user
export function checkUser(req, res) {
    return res.status(200).json(req.user);
}

export function logout(req, res) {
    clearAuthCookie(res);
    return res.json({ ok: true });
}

// Signs the browser out (also after the account is deleted, controllers/profileController.js)
export function clearAuthCookie(res) {
    res.clearCookie('token', cookieOptions);
}

// remember = false: a cookie without maxAge, which the browser drops when it is closed
function setAuthCookie(res, userId, remember = true) {
    const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const { maxAge, ...sessionOnly } = cookieOptions;
    res.cookie('token', token, remember ? cookieOptions : sessionOnly);
}

function takenError(field) {
    return { error: field === 'email' ? 'Email taken' : 'Username taken', field };
}
