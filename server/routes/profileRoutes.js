const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const {
  hashPassword,
  verifyPassword,
  requireAdmin,
  computeInitials,
} = require('../utils/auth');

function formatAdminProfile(admin) {
  return {
    id: String(admin._id),
    name: admin.name,
    initials: admin.initials || computeInitials(admin.name),
    email: admin.email || admin.username,
    phone: admin.phone || '',
    designation: admin.designation || 'Administrator',
    company: admin.company || 'Exofo',
    accountCreatedAt: admin.createdAt
      ? new Date(admin.createdAt).toISOString().split('T')[0]
      : '',
    unreadNotifications: admin.unreadNotifications || 0,
    twoFactorEnabled: Boolean(admin.twoFactorEnabled),
  };
}

/**
 * GET /api/profile
 * Get the signed-in admin's profile from MongoDB
 */
router.get('/', requireAdmin, async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.sub);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin profile not found.' });
    }
    res.json({ success: true, data: formatAdminProfile(admin) });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ success: false, message: 'Failed to load admin profile.' });
  }
});

/**
 * PUT /api/profile
 * Update the signed-in admin's profile in MongoDB
 */
router.put('/', requireAdmin, async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.sub);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin profile not found.' });
    }

    const { name, email, phone, designation, company } = req.body || {};
    if (name && String(name).trim()) {
      admin.name = String(name).trim();
      admin.initials = computeInitials(admin.name);
    }
    if (email !== undefined) admin.email = String(email).trim().toLowerCase();
    if (phone !== undefined) admin.phone = String(phone).trim();
    if (designation !== undefined) admin.designation = String(designation).trim();
    if (company !== undefined) admin.company = String(company).trim();

    await admin.save();
    res.json({ success: true, data: formatAdminProfile(admin) });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ success: false, message: 'Failed to update admin profile.' });
  }
});

/**
 * POST /api/profile/change-password
 * Verify current password and save new scrypt hash in MongoDB
 */
router.post('/change-password', requireAdmin, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    const admin = await Admin.findById(req.user.sub).select('+passwordHash');
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin account not found.' });
    }

    if (!verifyPassword(currentPassword, admin.passwordHash)) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    admin.passwordHash = hashPassword(newPassword);
    await admin.save();

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ success: false, message: 'Failed to update password.' });
  }
});

module.exports = router;
