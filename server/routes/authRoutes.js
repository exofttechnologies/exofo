const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const Employee = require('../models/Employee');
const {
  verifyPassword,
  signToken,
  requireAuth,
  escapeRegex,
  computeInitials,
} = require('../utils/auth');

/**
 * POST /api/auth/login
 * Unified login for Admins (by username/email) and Employees (by employeeId/email).
 * All passwords are verified strictly against MongoDB scrypt hashes.
 */
router.post('/login', async (req, res) => {
  try {
    const { loginId, password } = req.body || {};
    const trimmedId = String(loginId || '').trim();

    if (!trimmedId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username/Employee ID and password are required.',
      });
    }

    const pattern = new RegExp(`^${escapeRegex(trimmedId)}$`, 'i');

    // 1. Check Admin accounts in MongoDB
    const admin = await Admin.findOne({
      $or: [{ username: pattern }, { email: pattern }],
    }).select('+passwordHash');

    if (admin && verifyPassword(password, admin.passwordHash)) {
      const token = signToken({
        sub: String(admin._id),
        role: admin.role || 'admin',
        username: admin.username,
        name: admin.name,
      });

      return res.json({
        success: true,
        token,
        user: {
          id: String(admin._id),
          username: admin.username,
          email: admin.email || admin.username,
          name: admin.name,
          initials: admin.initials || computeInitials(admin.name),
          designation: admin.designation,
          role: admin.role || 'admin',
        },
      });
    }

    // 2. Check Employee accounts in MongoDB
    const employee = await Employee.findOne({
      $or: [{ employeeId: pattern }, { email: pattern }],
    });

    if (employee) {
      if (employee.accountStatus === 'Inactive') {
        return res.status(403).json({
          success: false,
          message: 'This employee account is inactive. Please contact an administrator.',
        });
      }

      if (verifyPassword(password, employee.passwordHash)) {
        const token = signToken({
          sub: String(employee._id),
          role: 'employee',
          employeeId: employee.employeeId,
          email: employee.email,
          name: employee.name,
        });

        return res.json({
          success: true,
          token,
          user: {
            id: String(employee._id),
            employeeId: employee.employeeId,
            email: employee.email,
            name: employee.name,
            initials: computeInitials(employee.name),
            designation: employee.designation,
            department: employee.department,
            role: 'employee',
          },
        });
      }
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid username, Employee ID, or password.',
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({
      success: false,
      message: 'Unable to authenticate right now. Please check server and MongoDB connection.',
    });
  }
});

/**
 * GET /api/auth/me
 * Validate active session token and return current user profile
 */
router.get('/me', requireAuth, async (req, res) => {
  try {
    if (req.user.role === 'employee') {
      const employee = await Employee.findById(req.user.sub).select('-passwordHash');
      if (!employee) {
        return res.status(404).json({ success: false, message: 'Employee account not found.' });
      }
      return res.json({
        success: true,
        user: {
          id: String(employee._id),
          employeeId: employee.employeeId,
          email: employee.email,
          name: employee.name,
          initials: computeInitials(employee.name),
          designation: employee.designation,
          department: employee.department,
          role: 'employee',
        },
      });
    }

    const admin = await Admin.findById(req.user.sub);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin account not found.' });
    }
    return res.json({
      success: true,
      user: {
        id: String(admin._id),
        username: admin.username,
        email: admin.email || admin.username,
        name: admin.name,
        initials: admin.initials || computeInitials(admin.name),
        designation: admin.designation,
        role: admin.role || 'admin',
      },
    });
  } catch (err) {
    console.error('Auth me error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load session user.' });
  }
});

module.exports = router;
