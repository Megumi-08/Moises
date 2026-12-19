import crypto from 'node:crypto';
import User from '../models/User.js';
import GatewayConfig from '../models/GatewayConfig.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  isDbConnected,
  mockUsers,
  nextMockId,
  persistMockStore,
  getJwtSecret,
  getMockGatewayHash,
  setMockGatewayHash,
} from '../mockStore.js';

const generateToken = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      name: user.name,
      email: user.email,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
};

const generateGatewayToken = () => {
  return jwt.sign(
    {
      userId: '000000000000000000000001',
      role: 'admin',
      name: 'Moises QA Admin',
      email: 'gateway@moises.store',
      scope: 'admin-gateway',
    },
    getJwtSecret(),
    { expiresIn: '2h' }
  );
};

const GATEWAY_WINDOW_MS = 10 * 60 * 1000;
const GATEWAY_MAX_ATTEMPTS = 5;
const gatewayAttemptLog = new Map();

const getClientKey = (req) =>
  String(req.headers['x-forwarded-for'] || req.ip || 'local')
    .split(',')[0]
    .trim();

const isGatewayRateLimited = (key) => {
  const now = Date.now();
  const entry = gatewayAttemptLog.get(key);
  if (!entry || now - entry.firstAt > GATEWAY_WINDOW_MS) {
    gatewayAttemptLog.delete(key);
    return false;
  }
  return entry.count >= GATEWAY_MAX_ATTEMPTS;
};

const recordGatewayFailure = (key) => {
  const now = Date.now();
  const entry = gatewayAttemptLog.get(key);
  if (!entry || now - entry.firstAt > GATEWAY_WINDOW_MS) {
    gatewayAttemptLog.set(key, { count: 1, firstAt: now });
    return;
  }
  entry.count += 1;
};

const constantTimeHashMatch = (candidate, expected) => {
  const digestA = crypto.createHash('sha256').update(String(candidate)).digest();
  const digestB = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(digestA, digestB);
};

const hashPasscodeScrypt = (passcode) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(passcode), salt, 64).toString('hex');
  return `${salt}:${derived}`;
};

const verifyPasscodeScrypt = (passcode, storedHash) => {
  if (typeof storedHash !== 'string' || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(passcode), salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
};

const loadStoredGatewayHash = async () => {
  if (!isDbConnected()) {
    return getMockGatewayHash();
  }
  const doc = await GatewayConfig.findOne({ key: 'default' }).lean();
  return doc?.passcodeHash || '';
};

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const escapeRegex = (val) => val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Register a new user account
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    if (!isDbConnected()) {
      const exists = mockUsers.find((u) => normalizeEmail(u.email) === email);
      if (exists) {
        return res.status(400).json({ message: 'User already exists' });
      }
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      const user = {
        _id: nextMockId(),
        name,
        email,
        password: hashedPassword,
        role: 'customer',
        phone: '',
        addresses: [],
        paymentMethods: [],
        createdAt: new Date().toISOString(),
      };
      mockUsers.push(user);
      persistMockStore();
      return res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user),
      });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    if (user) {
      return res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user),
      });
    }
    return res.status(400).json({ message: 'Invalid user data received' });
  } catch (error) {
    return res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Auth user & get token (Login)
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    if (!isDbConnected()) {
      const user = mockUsers.find((u) => normalizeEmail(u.email) === email);
      if (user && user.password && (await bcrypt.compare(password, user.password))) {
        return res.json({
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          token: generateToken(user),
        });
      }
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.findOne({ email: new RegExp(`^${escapeRegex(email)}$`, 'i') });
    }

    if (user && (await bcrypt.compare(password, user.password))) {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user),
      });
    }
    return res.status(401).json({ message: 'Invalid email or password' });
  } catch (error) {
    return res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Get logged-in user's profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const user = mockUsers.find((u) => String(u._id) === String(req.user._id));
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      });
    }

    const user = await User.findById(req.user._id);

    if (user) {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      });
    }
    return res.status(404).json({ message: 'User not found' });
  } catch {
    return res.status(500).json({ message: 'Server Error fetching profile' });
  }
};

// @desc    Update name, email, or password
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const nextName = req.body.name !== undefined ? String(req.body.name).trim() : '';
    const nextEmail = req.body.email !== undefined ? normalizeEmail(req.body.email) : '';

    if (req.body.email !== undefined && !nextEmail) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }
    if (req.body.password && String(req.body.password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    if (!isDbConnected()) {
      const user = mockUsers.find((u) => String(u._id) === String(req.user._id));
      if (!user) return res.status(404).json({ message: 'User not found' });
      if (nextEmail && nextEmail !== normalizeEmail(user.email)) {
        const conflict = mockUsers.find(
          (u) => String(u._id) !== String(user._id) && normalizeEmail(u.email) === nextEmail
        );
        if (conflict) {
          return res.status(400).json({ message: 'Email address is already in use.' });
        }
      }
      user.name = nextName || user.name;
      user.email = nextEmail || user.email;
      if (req.body.password) {
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(req.body.password, salt);
      }
      persistMockStore();
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user),
      });
    }

    const user = await User.findById(req.user._id);

    if (user) {
      if (nextEmail && nextEmail !== normalizeEmail(user.email)) {
        const conflict = await User.findOne({ email: nextEmail, _id: { $ne: user._id } });
        if (conflict) {
          return res.status(400).json({ message: 'Email address is already in use.' });
        }
      }
      user.name = nextName || user.name;
      user.email = nextEmail || user.email;

      if (req.body.password) {
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(req.body.password, salt);
      }

      const updatedUser = await user.save();

      return res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        token: generateToken(updatedUser),
      });
    }
    return res.status(404).json({ message: 'User not found' });
  } catch {
    return res.status(500).json({ message: 'Server Error updating profile' });
  }
};

// @desc    Check whether temporary admin gateway passcode is initialized
// @route   GET /api/auth/admin-gateway/status
// @access  Public
export const getAdminGatewayStatus = async (_req, res) => {
  try {
    const envCode = String(process.env.ADMIN_GATEWAY_CODE || '').trim();
    if (envCode) {
      return res.json({ configured: true });
    }
    const storedHash = await loadStoredGatewayHash();
    return res.json({ configured: Boolean(storedHash) });
  } catch {
    return res.status(500).json({ message: 'Unable to check gateway status.' });
  }
};

// @desc    Claim first-run temporary admin gateway passcode if unset on server
// @route   POST /api/auth/admin-gateway/claim
// @access  Public (one-time lockable bootstrap)
export const claimAdminGateway = async (req, res) => {
  try {
    const envCode = String(process.env.ADMIN_GATEWAY_CODE || '').trim();
    if (envCode) {
      return res.status(409).json({ message: 'Gateway codeword is already configured.' });
    }

    const existingHash = await loadStoredGatewayHash();
    if (existingHash) {
      return res.status(409).json({ message: 'Gateway codeword is already configured.' });
    }

    const rawPasscode = req.body?.passcode;
    if (typeof rawPasscode !== 'string') {
      return res.status(400).json({ message: 'Please enter a valid codeword.' });
    }
    const passcode = rawPasscode.trim();
    if (passcode.length < 4 || passcode.length > 64) {
      return res.status(400).json({ message: 'Codeword must be between 4 and 64 characters.' });
    }

    const nextHash = hashPasscodeScrypt(passcode);
    if (!isDbConnected()) {
      if (getMockGatewayHash()) {
        return res.status(409).json({ message: 'Gateway codeword is already configured.' });
      }
      setMockGatewayHash(nextHash);
    } else {
      try {
        await GatewayConfig.create({ key: 'default', passcodeHash: nextHash });
      } catch (err) {
        if (err?.code === 11000) {
          return res.status(409).json({ message: 'Gateway codeword is already configured.' });
        }
        throw err;
      }
    }

    return res.status(201).json({
      _id: '000000000000000000000001',
      name: 'Moises QA Admin',
      email: 'gateway@moises.store',
      role: 'admin',
      isGatewaySession: true,
      token: generateGatewayToken(),
    });
  } catch {
    return res.status(500).json({ message: 'Unable to initialize gateway.' });
  }
};

// @desc    Verify temporary admin gateway passcode and issue short-lived admin JWT
// @route   POST /api/auth/admin-gateway
// @access  Public (rate-limited + timing-safe)
export const verifyAdminGateway = async (req, res) => {
  try {
    const clientKey = getClientKey(req);
    if (isGatewayRateLimited(clientKey)) {
      return res.status(429).json({
        message: 'Too many failed codeword attempts. Please wait 10 minutes before trying again.',
      });
    }

    const rawPasscode = req.body?.passcode;
    if (typeof rawPasscode !== 'string' || !rawPasscode.trim()) {
      return res.status(400).json({ message: 'Please enter the gateway codeword.' });
    }
    const candidate = rawPasscode.trim();

    const envCode = String(process.env.ADMIN_GATEWAY_CODE || '').trim();
    if (envCode) {
      if (!constantTimeHashMatch(candidate, envCode)) {
        recordGatewayFailure(clientKey);
        return res.status(401).json({ message: 'Incorrect codeword. Access denied.' });
      }
      gatewayAttemptLog.delete(clientKey);
      return res.json({
        _id: '000000000000000000000001',
        name: 'Moises QA Admin',
        email: 'gateway@moises.store',
        role: 'admin',
        isGatewaySession: true,
        token: generateGatewayToken(),
      });
    }

    const storedHash = await loadStoredGatewayHash();
    if (!storedHash) {
      return res.status(409).json({
        message: 'Gateway codeword is not initialized yet.',
        needsClaim: true,
      });
    }

    if (!verifyPasscodeScrypt(candidate, storedHash)) {
      recordGatewayFailure(clientKey);
      return res.status(401).json({ message: 'Incorrect codeword. Access denied.' });
    }

    gatewayAttemptLog.delete(clientKey);
    return res.json({
      _id: '000000000000000000000001',
      name: 'Moises QA Admin',
      email: 'gateway@moises.store',
      role: 'admin',
      isGatewaySession: true,
      token: generateGatewayToken(),
    });
  } catch {
    return res.status(500).json({ message: 'Unable to verify gateway codeword.' });
  }
};