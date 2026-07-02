const jwt = require('jsonwebtoken');
const db = require('../db');

// Secret key for signing JWTs
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-12345!';

// Middleware to authenticate JWT token from HttpOnly cookies
async function authenticateToken(req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Fetch the fresh user details from the database
    const user = await db.getUserById(decoded.id);
    if (!user) {
      // Clear cookie if user no longer exists in DB
      res.clearCookie('token');
      return res.status(401).json({ error: 'User account not found. Please register or log in again.' });
    }

    // Exclude password from request object
    const { password, ...safeUser } = user;
    req.user = safeUser;
    
    next();
  } catch (error) {
    res.clearCookie('token');
    return res.status(403).json({ error: 'Invalid or expired session. Please log in again.' });
  }
}

// Middleware to check roles (e.g., admin)
function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    
    if (req.user.role !== role) {
      return res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
    }
    
    next();
  };
}

module.exports = {
  authenticateToken,
  requireRole,
  JWT_SECRET
};
