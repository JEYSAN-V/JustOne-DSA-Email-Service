const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { signToken } = require('../config/jwt');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

const normalizeEmail = (email) =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

const getGoogleClient = () => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new Error('GOOGLE_CLIENT_ID is not defined in environment variables');
  }
  return new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
};

// POST /api/auth/signup
const signup = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (!email || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      return res
        .status(400)
        .json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long` });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({ email, password: hashedPassword, authProvider: 'local' });
    await user.save();

    const token = signToken(user._id);

    return res.status(201).json({
      token,
      user: { id: user._id, email: user.email },
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: 'User already exists' });
    }
    // eslint-disable-next-line no-console
    console.error('Signup error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (!email || !password || typeof password !== 'string') {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const query = User.findOne({ email });
    const user =
      typeof query?.select === 'function' ? await query.select('+password') : await query;

    if (!user || !user.password) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = signToken(user._id);

    return res.json({
      token,
      user: { id: user._id, email: user.email },
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/google
const googleAuth = async (req, res) => {
  try {
    const token = req.body?.token;
    if (!token) {
      return res.status(400).json({ message: 'Google token is required' });
    }

    const client = getGoogleClient();
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const email = normalizeEmail(payload?.email);
    if (!email || payload?.email_verified === false) {
      return res.status(400).json({ message: 'Failed to retrieve verified email from Google' });
    }

    let user = await User.findOne({ email });

    if (!user) {
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const hashedPassword = await bcrypt.hash(randomPassword, 10);

      user = new User({
        email,
        password: hashedPassword,
        authProvider: 'google',
      });
      await user.save();
    }

    const jwtToken = signToken(user._id);

    return res.json({
      token: jwtToken,
      user: { id: user._id, email: user.email },
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Google auth error:', error);
    return res.status(400).json({ message: 'Google login failed' });
  }
};

module.exports = {
  signup,
  login,
  googleAuth,
};
