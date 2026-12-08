import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { isDbConnected, mockUsers, nextMockId } from '../mockStore.js';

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

    res.json({ users, page, pages: Math.ceil(count / pageSize) });
  } catch (error) {
    res.status(500).json({ message: 'Server Error: Could not fetch users' });
  }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const idx = mockUsers.findIndex((u) => u._id === req.params.id);
      if (idx === -1) return res.status(404).json({ message: 'User not found' });
      if (mockUsers[idx].role === 'admin') {
        return res.status(400).json({ message: 'Cannot delete admin users' });
      }
      mockUsers.splice(idx, 1);
      return res.json({ message: 'User removed' });
    }

    const user = await User.findById(req.params.id);

    if (user) {
      if (user.role === 'admin') {
        return res.status(400).json({ message: 'Cannot delete admin users' });
      }

      await User.findByIdAndDelete(req.params.id);
      res.json({ message: 'User removed' });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error: Could not delete user' });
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
      const user = mockUsers.find((u) => u._id === req.params.id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      user.role = nextRole;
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
  } catch (error) {
    return res.status(500).json({ message: 'Server Error: Could not update user role' });
  }
};

// @desc    Get logged in user profile details
// @route   GET /api/users/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const user = mockUsers.find((u) => u._id === req.user._id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json({
        name: user.name,
        email: user.email,
        phone: user.phone,
        addresses: user.addresses,
        paymentMethods: user.paymentMethods,
      });
    }

    const user = await User.findById(req.user._id);
    if (user) {
      res.json({
        name: user.name,
        email: user.email,
        phone: user.phone,
        addresses: user.addresses,
        paymentMethods: user.paymentMethods,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching profile' });
  }
};

// @desc    Update user profile, addresses, payments, and passwords
// @route   PUT /api/users/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const { action } = req.body;

    if (!isDbConnected()) {
      const user = mockUsers.find((u) => u._id === req.user._id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      if (action === 'updatePassword') {
        const isMatch = await bcrypt.compare(req.body.currentPassword, user.password);
        if (!isMatch) {
          return res.status(401).json({ message: 'Wrong Current Password' });
        }
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(req.body.newPassword, salt);
        return res.json({ message: 'Password Updated Successfully' });
      }

      if (action === 'updateProfile') {
        user.name = req.body.name || user.name;
        user.email = req.body.email || user.email;
        user.phone = req.body.phone || user.phone;
        return res.json({
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          token: req.headers.authorization.split(' ')[1],
        });
      }

      if (action === 'addAddress') {
        user.addresses.push({ _id: nextMockId(), ...req.body.address });
        return res.json(user.addresses);
      }
      if (action === 'deleteAddress') {
        user.addresses = user.addresses.filter((addr) => addr._id !== req.body.addressId);
        return res.json(user.addresses);
      }

      if (action === 'addCard') {
        if (user.paymentMethods.length >= 2) {
          return res.status(400).json({ message: 'Maximum 2 cards allowed' });
        }
        user.paymentMethods.push({ _id: nextMockId(), ...req.body.card });
        return res.json(user.paymentMethods);
      }
      if (action === 'deleteCard') {
        user.paymentMethods = user.paymentMethods.filter((card) => card._id !== req.body.cardId);
        return res.json(user.paymentMethods);
      }

      return res.status(400).json({ message: 'Unknown action' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (action === 'updatePassword') {
      const isMatch = await user.matchPassword(req.body.currentPassword);
      if (!isMatch) {
        return res.status(401).json({ message: 'Wrong Current Password' });
      }
      user.password = req.body.newPassword;
      await user.save();
      return res.json({ message: 'Password Updated Successfully' });
    }

    if (action === 'updateProfile') {
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;
      user.phone = req.body.phone || user.phone;

      const updatedUser = await user.save();
      return res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        token: req.headers.authorization.split(' ')[1],
      });
    }

    if (action === 'addAddress') {
      user.addresses.push(req.body.address);
      await user.save();
      return res.json(user.addresses);
    }
    if (action === 'deleteAddress') {
      user.addresses = user.addresses.filter((addr) => addr._id.toString() !== req.body.addressId);
      await user.save();
      return res.json(user.addresses);
    }

    if (action === 'addCard') {
      if (user.paymentMethods.length >= 2) {
        return res.status(400).json({ message: 'Maximum 2 cards allowed' });
      }
      user.paymentMethods.push(req.body.card);
      await user.save();
      return res.json(user.paymentMethods);
    }
    if (action === 'deleteCard') {
      user.paymentMethods = user.paymentMethods.filter((card) => card._id.toString() !== req.body.cardId);
      await user.save();
      return res.json(user.paymentMethods);
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};