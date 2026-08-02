import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Helper function to generate the digital VIP pass (JWT) matching your exact structure
const generateToken = (userId, role) => {
  return jwt.sign(
    { userId, role }, 
    process.env.JWT_SECRET, 
    { expiresIn: '7d' } // Kept your 7-day expiration!
  );
};

// @desc    Register a new user account
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Check if the user already exists in the database
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // 2. Hash the password for security using Bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create the user in MongoDB
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role, // Kept your 'role' field!
        token: generateToken(user._id, user.role),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data received' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// @desc    Auth user & get token (Login)
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check if a user with this email exists in MongoDB
    const user = await User.findOne({ email });

    // 2. If user exists, use Bcrypt to compare passwords
    if (user && (await bcrypt.compare(password, user.password))) {
      
      // Send the success ticket back to React
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role, // Kept your 'role' field!
        token: generateToken(user._id, user.role),
      });
    } else {
      // 401 means "Unauthorized" (Wrong email or password)
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

// NEW: @desc    Get logged-in user's profile
// NEW: @route   GET /api/auth/profile
// NEW: @access  Private
export const getUserProfile = async (req, res) => {
  try {
    // req.user will be securely provided by our future authMiddleware
    const user = await User.findById(req.user._id);

    if (user) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error fetching profile' });
  }
};

// NEW: @desc    Update name, email, or password
// NEW: @route   PUT /api/auth/profile
// NEW: @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      // Update fields if they were typed in, otherwise keep the old ones
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;

      // If the user is trying to update their password, we must re-hash the new one!
      if (req.body.password) {
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(req.body.password, salt);
      }

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        token: generateToken(updatedUser._id, updatedUser.role), // Give them a fresh token
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error updating profile' });
  }
};