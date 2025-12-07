import express from 'express';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import { getPool, sql } from '../database/connection.js';
import { generateToken, authenticate } from '../middleware/auth.js';

const router = express.Router();

// Login
router.post('/login', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    const pool = getPool();

    const result = await pool.request()
      .input('email', sql.NVarChar, email)
      .query('SELECT * FROM Users WHERE Email = @email');

    const user = result.recordset[0];

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isValidPassword = await bcrypt.compare(password, user.PasswordHash);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = generateToken(user);

    res.json({
      token,
      user: {
        id: user.Id,
        name: user.Name,
        email: user.Email,
        role: user.Role,
        createdAt: user.CreatedAt
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Register
router.post('/register', [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password } = req.body;
    const pool = getPool();

    // Check if email exists
    const existingUser = await pool.request()
      .input('email', sql.NVarChar, email)
      .query('SELECT Id FROM Users WHERE Email = @email');

    if (existingUser.recordset.length > 0) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('email', sql.NVarChar, email)
      .input('password', sql.NVarChar, hashedPassword)
      .query(`
        INSERT INTO Users (Name, Email, PasswordHash, Role) 
        OUTPUT INSERTED.*
        VALUES (@name, @email, @password, 'user')
      `);

    const user = result.recordset[0];
    const token = generateToken(user);

    res.status(201).json({
      token,
      user: {
        id: user.Id,
        name: user.Name,
        email: user.Email,
        role: user.Role,
        createdAt: user.CreatedAt
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    
    // Provide more specific error messages
    if (error.code === 'EREQUEST') {
      res.status(500).json({ message: 'Database error: ' + error.message });
    } else if (error.number === 2627 || error.number === 2601) {
      // SQL Server unique constraint violation
      res.status(400).json({ message: 'Email already registered' });
    } else {
      res.status(500).json({ message: 'Server error: ' + error.message });
    }
  }
});

// Update Profile
router.put('/profile', authenticate, [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').isEmail().withMessage('Valid email is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email } = req.body;
    const userId = req.user.id;
    const pool = getPool();

    // Check if email is already taken by another user
    const existingUser = await pool.request()
      .input('email', sql.NVarChar, email)
      .input('userId', sql.Int, userId)
      .query('SELECT Id FROM Users WHERE Email = @email AND Id != @userId');

    if (existingUser.recordset.length > 0) {
      return res.status(400).json({ message: 'Email already in use by another account' });
    }

    // Update user
    const result = await pool.request()
      .input('name', sql.NVarChar, name)
      .input('email', sql.NVarChar, email)
      .input('userId', sql.Int, userId)
      .query(`
        UPDATE Users 
        SET Name = @name, Email = @email, UpdatedAt = GETUTCDATE()
        OUTPUT INSERTED.*
        WHERE Id = @userId
      `);

    const user = result.recordset[0];

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user.Id,
        name: user.Name,
        email: user.Email,
        role: user.Role,
        createdAt: user.CreatedAt
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Change Password
router.put('/password', authenticate, [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;
    const pool = getPool();

    // Get current user
    const userResult = await pool.request()
      .input('userId', sql.Int, userId)
      .query('SELECT * FROM Users WHERE Id = @userId');

    const user = userResult.recordset[0];

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.PasswordHash);
    if (!isValidPassword) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool.request()
      .input('password', sql.NVarChar, hashedPassword)
      .input('userId', sql.Int, userId)
      .query(`
        UPDATE Users 
        SET PasswordHash = @password, UpdatedAt = GETUTCDATE()
        WHERE Id = @userId
      `);

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;


