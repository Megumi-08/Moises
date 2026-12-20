import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { isDbConnected, mockUsers, persistMockStore, getJwtSecret } from '../mockStore.js';

export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, getJwtSecret());

      if (decoded.scope === 'admin-gateway' && decoded.role === 'admin') {
        req.user = {
          _id: String(decoded.userId || '000000000000000000000001'),
          name: decoded.name || 'Moises QA Admin',
          email: String(decoded.email || 'gateway@moises.store'),
          role: 'admin',
          isGatewaySession: true,
        };
        return next();
      }

      if (isDbConnected()) {
        req.user = await User.findById(decoded.userId).select('-password');
      } else {
        let found = decoded.email
          ? mockUsers.find(
              (u) => String(u.email || '').toLowerCase() === String(decoded.email).toLowerCase()
            )
          : null;
        if (!found) {
          found = mockUsers.find((u) => String(u._id) === String(decoded.userId));
        }
        // Rehydrate verified in-memory session if server restarted
        if (!found && decoded.userId) {
          found = {
            _id: String(decoded.userId),
            name: decoded.name || 'Moises Member',
            email: String(decoded.email || '').toLowerCase(),
            password: '',
            role: decoded.role === 'admin' ? 'admin' : 'customer',
            phone: '',
            addresses: [],
            paymentMethods: [],
            createdAt: new Date().toISOString(),
          };
          mockUsers.push(found);
          persistMockStore();
        }
        if (found) {
          const { password: _, ...safeUser } = found;
          req.user = safeUser;
        }
      }

      if (!req.user) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      return next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  return res.status(401).json({ message: 'Not authorized, no token provided' });
};

export const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({ message: 'Not authorized as an admin' });
};