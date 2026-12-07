const jwt = require('jsonwebtoken');

const generateToken = (id, role) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET must be configured before issuing tokens');
    }
    return jwt.sign({ id, role }, secret, {
        expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    });
};

module.exports = generateToken;
