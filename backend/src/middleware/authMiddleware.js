const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
    const authorization = req.headers.authorization;
    const match = typeof authorization === 'string'
        ? authorization.match(/^Bearer\s+([^\s]+)$/i)
        : null;
    if (!match) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    try {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error('JWT_SECRET is not configured');
        }
        const decoded = jwt.verify(match[1], secret);
        if (!Number.isInteger(decoded.id) || decoded.id < 1 ||
            !['ADMIN', 'STUDENT'].includes(decoded.role)) {
            throw new Error('JWT claims are invalid');
        }
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }
};

module.exports = authMiddleware;
