import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.userId).select('-password');
      
      return next(); // <-- ADDED RETURN: Safely moves to the controller!
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Not authorized, token failed' }); // <-- ADDED RETURN
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' }); // <-- ADDED RETURN
  }
};

export const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next(); // <-- ADDED RETURN
  } else {
    return res.status(401).json({ message: 'Not authorized as an admin' }); // <-- ADDED RETURN
  }
};