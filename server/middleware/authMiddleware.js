const User = require('../models/User');
const { verifyToken } = require('../utils/jwt');

const requireAuth = async (req, res, next) => {
    try {
        const header = req.headers.authorization || '';
        const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
        if (!token) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const decoded = verifyToken(token);
        if (!decoded || !decoded.sub) {
            return res.status(401).json({ message: 'Invalid or expired session token' });
        }

        const user = await User.findById(decoded.sub);
        if (!user) {
            return res.status(401).json({ message: 'User account not found' });
        }

        req.user = user;
        next();
    } catch (err) {
        next(err);
    }
};

module.exports = { requireAuth };
