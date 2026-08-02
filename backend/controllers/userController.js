import User from '../models/User.js';

// @desc    Get all users (Admin only) with Pagination & Sorting
// @route   GET /api/users
// @access  Private/Admin
export const getUsers = async (req, res) => {
  try {
    const pageSize = 20; // 👉 You asked for 20 users per page!
    const page = Number(req.query.pageNumber) || 1;

    const count = await User.countDocuments({});
    
    const users = await User.find({})
      .sort({ createdAt: -1 }) // 👉 NEWEST USERS FIRST
      .select('-password') // Security: Never send passwords to the frontend!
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
    const user = await User.findById(req.params.id);

    if (user) {
      // Backend security check: Prevent deleting other admins!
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

// =========================================================
// 👉 NEW ACCOUNT PORTAL FUNCTIONS ADDED BELOW
// =========================================================

// @desc    Get logged in user profile details
// @route   GET /api/users/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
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
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { action } = req.body;

    // 🚦 TAB 1: Password Manager
    if (action === 'updatePassword') {
      const isMatch = await user.matchPassword(req.body.currentPassword);
      if (!isMatch) {
        return res.status(401).json({ message: 'Wrong Current Password' }); // Triggers the red line!
      }
      user.password = req.body.newPassword;
      await user.save();
      return res.json({ message: 'Password Updated Successfully' });
    }

    // 🚦 TAB 2: Personal Information
    if (action === 'updateProfile') {
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;
      user.phone = req.body.phone || user.phone;
      
      const updatedUser = await user.save();
      return res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        token: req.headers.authorization.split(' ')[1] // Keep them logged in!
      });
    }

    // 🚦 TAB 3: Address Management
    if (action === 'addAddress') {
      user.addresses.push(req.body.address);
      await user.save();
      return res.json(user.addresses);
    }
    if (action === 'deleteAddress') {
      user.addresses = user.addresses.filter(addr => addr._id.toString() !== req.body.addressId);
      await user.save();
      return res.json(user.addresses);
    }

    // 🚦 TAB 4: Payment Management
    if (action === 'addCard') {
      if (user.paymentMethods.length >= 2) {
        return res.status(400).json({ message: 'Maximum 2 cards allowed' });
      }
      user.paymentMethods.push(req.body.card);
      await user.save();
      return res.json(user.paymentMethods);
    }
    if (action === 'deleteCard') {
      user.paymentMethods = user.paymentMethods.filter(card => card._id.toString() !== req.body.cardId);
      await user.save();
      return res.json(user.paymentMethods);
    }

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};