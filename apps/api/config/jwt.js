const jwt = require('jsonwebtoken');

const JWT_EXPIRES_IN = '1h';

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }
  return process.env.JWT_SECRET;
};

const signToken = (userId) =>
  jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: JWT_EXPIRES_IN,
  });

const verifyToken = (token) => jwt.verify(token, getJwtSecret());

module.exports = {
  getJwtSecret,
  signToken,
  verifyToken,
};
