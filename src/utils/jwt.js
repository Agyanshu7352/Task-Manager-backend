const jwt = require('jsonwebtoken');
const RefreshToken = require('../models/Refreshtoken');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your_refresh_token_secret';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '30d';

/**
 * Generate access token
 */
const generateAccessToken = (user) => {
  const payload = {
    id: user._id || user.id,
    email: user.email,
    username: user.username,
    role: user.role,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

/**
 * Generate refresh token
 */
const generateRefreshToken = (user) => {
  const payload = {
    id: user._id || user.id,
    email: user.email,
  };

  return jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN });
};

/**
 * Verify access token
 */
const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

/**
 * Verify refresh token
 */
const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET);
  } catch (error) {
    throw new Error('Invalid or expired refresh token');
  }
};

/**
 * Store refresh token in database
 */
const storeRefreshToken = async (userId, token) => {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

  await RefreshToken.create({
    userId,
    token,
    expiresAt,
  });
};

/**
 * Verify refresh token exists in database
 */
const validateRefreshToken = async (token) => {
  const refreshToken = await RefreshToken.findOne({
    token,
    expiresAt: { $gt: new Date() },
  });

  return !!refreshToken;
};

/**
 * Delete refresh token from database
 */
const deleteRefreshToken = async (token) => {
  await RefreshToken.deleteOne({ token });
};

/**
 * Delete all refresh tokens for a user
 */
const deleteUserRefreshTokens = async (userId) => {
  await RefreshToken.deleteMany({ userId });
};

/**
 * Clean up expired tokens
 */
const cleanupExpiredTokens = async () => {
  await RefreshToken.deleteMany({ expiresAt: { $lt: new Date() } });
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  storeRefreshToken,
  validateRefreshToken,
  deleteRefreshToken,
  deleteUserRefreshTokens,
  cleanupExpiredTokens,
};