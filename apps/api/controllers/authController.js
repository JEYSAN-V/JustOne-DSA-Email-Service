const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { signToken } = require('../config/jwt');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

const normalizeEmail = (email) =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

const getUserProviders = (user) => {
  if (Array.isArray(user?.providers) && user.providers.length > 0) {
    return [...new Set(user.providers)];
  }
  return [user?.authProvider === 'google' ? 'google' : 'local'];
};

const serializeAuthUser = (user) => {
  const providers = getUserProviders(user);
  return {
    id: user._id,
    email: user.email,
    authProvider: user.authProvider || providers[0],
    providers,
    emailVerified: Boolean(user.emailVerified),
  };
};

const getGoogleClient = () => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    return null;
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
      const existingProviders = getUserProviders(existingUser);
      if (!existingProviders.includes('local') && existingProviders.includes('google')) {
        return res.status(409).json({
          message:
            'An account with this email already uses Google Sign-In. Please continue with Google.',
        });
      }
      return res.status(409).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      email,
      password: hashedPassword,
      authProvider: 'local',
      providers: ['local'],
      emailVerified: false,
    });
    await user.save();

    const token = signToken(user._id);

    return res.status(201).json({
      token,
      user: serializeAuthUser(user),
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

    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const providers = getUserProviders(user);
    if (!providers.includes('local') && providers.includes('google')) {
      return res.status(400).json({
        message: 'This account uses Google Sign-In. Please continue with Google.',
      });
    }

    if (!user.password) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = signToken(user._id);

    return res.json({
      token,
      user: serializeAuthUser(user),
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/google
const googleAuth = async (req, res) => {
  const token = req.body?.token;
  if (!token) {
    return res.status(400).json({ message: 'Google token is required' });
  }

  const client = getGoogleClient();
  if (!client) {
    return res
      .status(503)
      .json({ message: 'Google sign-in is not configured on the server' });
  }

  try {
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const email = normalizeEmail(payload?.email);
    const googleId = typeof payload?.sub === 'string' ? payload.sub.trim() : '';

    if (!email || !payload?.email_verified || !googleId) {
      return res
        .status(400)
        .json({ message: 'Failed to retrieve verified email from Google' });
    }

    let user = await User.findOne({ googleId });

    if (!user) {
      user = await User.findOne({ email });

      if (user) {
        const providers = getUserProviders(user);
        if (user.googleId && user.googleId !== googleId) {
          return res.status(409).json({
            message: 'This email is already linked to a different Google account.',
          });
        }

        const isLegacyGoogleUser = !user.googleId && providers.includes('google');
        const isVerifiedAccount = Boolean(user.emailVerified);

        if (!isLegacyGoogleUser && !isVerifiedAccount) {
          // Verified Google proves inbox ownership: replace the untrusted local
          // password atomically so any pre-registered password can no longer log in.
          user = await User.findByIdAndUpdate(
            user._id,
            {
              $set: {
                googleId,
                authProvider: 'google',
                providers: ['google'],
                emailVerified: true,
              },
              $unset: { password: '' },
            },
            { new: true }
          );
          if (!user) {
            return res.status(404).json({
              message: 'Account not found. Please try signing in again.',
            });
          }
        } else {
          user.googleId = googleId;
          user.providers = [...new Set([...providers, 'google'])];
          user.emailVerified = true;
          if (typeof user.save === 'function') {
            await user.save();
          }
        }
      } else {
        user = new User({
          email,
          googleId,
          authProvider: 'google',
          providers: ['google'],
          emailVerified: true,
        });
        await user.save();
      }
    }

    const jwtToken = signToken(user._id);

    return res.json({
      token: jwtToken,
      user: serializeAuthUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res
        .status(409)
        .json({ message: 'Account already exists. Please try signing in again.' });
    }
    // eslint-disable-next-line no-console
    console.error('Google auth error:', error);
    return res.status(400).json({ message: 'Google login failed' });
  }
};

module.exports = {
  signup,
  login,
  googleAuth,
  getUserProviders,
  serializeAuthUser,
};
