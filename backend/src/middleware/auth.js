const jwt = require('jsonwebtoken');
const { User, ApiKey } = require('../models');

const jwtSecret = process.env.JWT_SECRET || 'dev-secret';

const authenticate = async (req, res, next) => {
  try {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    const decoded = jwt.verify(token, jwtSecret);

    // BURASI ÇOK ÖNEMLİ
    req.userId = decoded.userId;
    req.userRole = decoded.role;

    next();

  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

module.exports = {
  authenticate
};