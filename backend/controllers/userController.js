import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { isDbConnected, mockUsers, nextMockId, persistMockStore } from '../mockStore.js';

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

// @desc    Get all users (Admin only) with Pagination & Sorting
// @route   GET /api/users
// @access  Private/Admin
export const getUsers = async (req, res) => {
  try {
    const pageSize = 20;
    const page = Number(req.query.pageNumber) || 1;

    if (!isDbConnected()) {
      const sorted = [...mockUsers].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const count = sorted.length;
      const users = sorted
        .slice(pageSize * (page - 1), pageSize * page)
        .map(({ password: _, ...rest }) => rest);
      return res.json({ users, page, pages: Math.max(1, Math.ceil(count / pageSize)) });
    }

    const count = await User.countDocuments({});

    const users = await User.find({})
      .sort({ createdAt: -1 })
      .select('-password')
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    return res.json({ users, page, pages: Math.max(1, Math.ceil(count / pageSize)) });
  } catch {
    return res.status(500).json({ message: 'Server Error: Could not fetch users' });
  }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const idx = mockUsers.findIndex((u) => String(u._id) === String(req.params.id));
      if (idx === -1) return res.status(404).json({ message: 'User not found' });
      if (mockUsers[idx].role === 'admin') {
        return res.status(400).json({ message: 'Cannot delete admin users' });
      }
      mockUsers.splice(idx, 1);
      persistMockStore();
      return res.json({ message: 'User removed' });
    }

    const user = await User.findById(req.params.id);

    if (user) {
      if (user.role === 'admin') {
        return res.status(400).json({ message: 'Cannot delete admin users' });
      }

      await User.findByIdAndDelete(req.params.id);
      return res.json({ message: 'User removed' });
    }
    return res.status(404).json({ message: 'User not found' });
  } catch {
    return res.status(500).json({ message: 'Server Error: Could not delete user' });
  }
};

// @desc    Update user role (Admin only)
// @route   PUT /api/users/:id/role
// @access  Private/Admin
export const updateUserRole = async (req, res) => {
  try {
    const nextRole = req.body.role === 'admin' ? 'admin' : 'customer';

    if (String(req.params.id) === String(req.user._id) && nextRole !== 'admin') {
      return res.status(400).json({ message: 'Cannot demote your own active admin account' });
    }

    if (!isDbConnected()) {
      const user = mockUsers.find((u) => String(u._id) === String(req.params.id));
      if (!user) return res.status(404).json({ message: 'User not found' });
      user.role = nextRole;
      persistMockStore();
      const { password: _, ...safe } = user;
      return res.json(safe);
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.role = nextRole;
    const updated = await user.save();
    return res.json({
      _id: updated._id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
    });
  } catch {
    return res.status(500).json({ message: 'Server Error: Could not update user role' });
  }
};

// @desc    Get logged in user profile details
// @route   GET /api/users/profile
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
        phone: user.phone || '',
        addresses: Array.isArray(user.addresses) ? user.addresses : [],
        paymentMethods: Array.isArray(user.paymentMethods) ? user.paymentMethods : [],
      });
    }

    const user = await User.findById(req.user._id);
    if (user) {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || '',
        addresses: Array.isArray(user.addresses) ? user.addresses : [],
        paymentMethods: Array.isArray(user.paymentMethods) ? user.paymentMethods : [],
      });
    }
    return res.status(404).json({ message: 'User not found' });
  } catch {
    return res.status(500).json({ message: 'Server error fetching profile' });
  }
};

// @desc    Update user profile, addresses, payments, and passwords
// @route   PUT /api/users/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const { action } = req.body;
    const token = req.headers.authorization?.split(' ')[1];

    if (!isDbConnected()) {
      const user = mockUsers.find((u) => String(u._id) === String(req.user._id));
      if (!user) return res.status(404).json({ message: 'User not found' });

      if (action === 'updatePassword') {
        if (!req.body.currentPassword || !req.body.newPassword) {
          return res.status(400).json({ message: 'Current and new passwords are required.' });
        }
        if (String(req.body.newPassword).length < 6) {
          return res.status(400).json({ message: 'New password must be at least 6 characters.' });
        }
        if (user.password) {
          const isMatch = await bcrypt.compare(req.body.currentPassword, user.password);
          if (!isMatch) {
            return res.status(400).json({ message: 'Wrong Current Password' });
          }
        }
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(req.body.newPassword, salt);
        persistMockStore();
        return res.json({ message: 'Password Updated Successfully' });
      }

      if (action === 'updateProfile') {
        const nextName = String(req.body.name || '').trim();
        const nextEmail = normalizeEmail(req.body.email || user.email);
        if (!nextName || !nextEmail) {
          return res.status(400).json({ message: 'Name and email are required.' });
        }
        const conflict = mockUsers.find(
          (u) => String(u._id) !== String(user._id) && normalizeEmail(u.email) === nextEmail
        );
        if (conflict) {
          return res.status(400).json({ message: 'Email address is already in use.' });
        }
        user.name = nextName;
        user.email = nextEmail;
        user.phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : user.phone || '';
        persistMockStore();
        return res.json({
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          token,
        });
      }

      if (action === 'addAddress') {
        if (!req.body.address || typeof req.body.address !== 'object') {
          return res.status(400).json({ message: 'Address payload is required.' });
        }
        user.addresses = Array.isArray(user.addresses) ? user.addresses : [];
        user.addresses.push({ _id: nextMockId(), ...req.body.address });
        persistMockStore();
        return res.json(user.addresses);
      }
      if (action === 'deleteAddress') {
        user.addresses = (user.addresses || []).filter(
          (addr) => String(addr._id) !== String(req.body.addressId)
        );
        persistMockStore();
        return res.json(user.addresses);
      }

      if (action === 'addCard') {
        if (!req.body.card || typeof req.body.card !== 'object') {
          return res.status(400).json({ message: 'Card payload is required.' });
        }
        user.paymentMethods = Array.isArray(user.paymentMethods) ? user.paymentMethods : [];
        if (user.paymentMethods.length >= 2) {
          return res.status(400).json({ message: 'Maximum 2 cards allowed' });
        }
        user.paymentMethods.push({ _id: nextMockId(), ...req.body.card });
        persistMockStore();
        return res.json(user.paymentMethods);
      }
      if (action === 'deleteCard') {
        user.paymentMethods = (user.paymentMethods || []).filter(
          (card) => String(card._id) !== String(req.body.cardId)
        );
        persistMockStore();
        return res.json(user.paymentMethods);
      }

      return res.status(400).json({ message: 'Unknown action' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (action === 'updatePassword') {
      if (!req.body.currentPassword || !req.body.newPassword) {
        return res.status(400).json({ message: 'Current and new passwords are required.' });
      }
      if (String(req.body.newPassword).length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters.' });
      }
      const isMatch = await user.matchPassword(req.body.currentPassword);
      if (!isMatch) {
        return res.status(400).json({ message: 'Wrong Current Password' });
      }
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(req.body.newPassword, salt);
      await user.save();
      return res.json({ message: 'Password Updated Successfully' });
    }

    if (action === 'updateProfile') {
      const nextName = String(req.body.name || '').trim();
      const nextEmail = normalizeEmail(req.body.email || user.email);
      if (!nextName || !nextEmail) {
        return res.status(400).json({ message: 'Name and email are required.' });
      }
      user.name = nextName;
      user.email = nextEmail;
      user.phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : user.phone || '';

      const updatedUser = await user.save();
      return res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        phone: updatedUser.phone,
        token,
      });
    }

    if (action === 'addAddress') {
      if (!req.body.address || typeof req.body.address !== 'object') {
        return res.status(400).json({ message: 'Address payload is required.' });
      }
      user.addresses.push(req.body.address);
      await user.save();
      return res.json(user.addresses);
    }
    if (action === 'deleteAddress') {
      user.addresses = user.addresses.filter(
        (addr) => addr._id.toString() !== String(req.body.addressId)
      );
      await user.save();
      return res.json(user.addresses);
    }

    if (action === 'addCard') {
      if (!req.body.card || typeof req.body.card !== 'object') {
        return res.status(400).json({ message: 'Card payload is required.' });
      }
      if (user.paymentMethods.length >= 2) {
        return res.status(400).json({ message: 'Maximum 2 cards allowed' });
      }
      user.paymentMethods.push(req.body.card);
      await user.save();
      return res.json(user.paymentMethods);
    }
    if (action === 'deleteCard') {
      user.paymentMethods = user.paymentMethods.filter(
        (card) => card._id.toString() !== String(req.body.cardId)
      );
      await user.save();
      return res.json(user.paymentMethods);
    }

    return res.status(400).json({ message: 'Unknown action' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Server error updating profile' });
  }
};