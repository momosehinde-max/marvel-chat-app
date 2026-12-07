const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config');

function vrify(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        message: 'No token provided'
      });
    }

    const [scheme, token] = authHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({
        message: 'Invalid or expired token'
      });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded || typeof decoded.id !== 'string') {
      return res.status(401).json({
        message: 'Invalid or expired token'
      });
    }

    req.user = decoded.id;
    return next();
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token'
    });
  }
}

module.exports = vrify;
