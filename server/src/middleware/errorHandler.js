export default function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);
    console.error(err);
    const status = err.status || err.statusCode || 500;
    // Do not send internal details (database errors and so on) to the client
    const message = status < 500 ? err.message : 'Server error';
    res.status(status).json({ error: message });
}
