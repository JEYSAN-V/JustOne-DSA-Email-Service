const User = require('../models/User');
const { getUserProviders } = require('./authController');

const formatUserProfile = (user) => {
  const providers = getUserProviders(user);
  return {
    id: user._id,
    email: user.email,
    paused: Boolean(user.paused),
    authProvider: user.authProvider || providers[0],
    providers,
    emailVerified: Boolean(user.emailVerified),
    platforms: ['leetcode', 'gfg'],
    schedule: '06:30 IST',
    lastSent: {
      leetcode: user.lastSent?.leetcode || null,
      gfg: user.lastSent?.gfg || null,
    },
  };
};

// GET /api/user/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({ user: formatUserProfile(user) });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Get user error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// PATCH /api/user/me
const updateMe = async (req, res) => {
  try {
    const { paused } = req.body || {};
    if (typeof paused !== 'boolean') {
      return res.status(400).json({ message: 'paused must be a boolean' });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: { paused } },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({ user: formatUserProfile(user) });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Update user error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getMe,
  updateMe,
};
