const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const { protect, adminOnly } = require('../middleware/auth');

// GET /api/profile - get currently signed-in admin profile
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin profile not found' });
    }
    res.json({ success: true, data: admin.toProfile() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/profile - update currently signed-in admin profile
router.put('/', protect, adminOnly, async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin profile not found' });
    }

    if (req.body.name) admin.name = req.body.name;
    if (req.body.email) admin.email = req.body.email;
    if (req.body.phone !== undefined) admin.phone = req.body.phone;
    if (req.body.designation) admin.designation = req.body.designation;
    if (req.body.company) admin.company = req.body.company;
    if (req.body.avatar !== undefined) admin.avatar = req.body.avatar;

    await admin.save();
    res.json({ success: true, data: admin.toProfile() });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/profile/change-password - change signed-in admin password
router.post('/change-password', protect, adminOnly, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const admin = await Admin.findById(req.user.id).select('+password');
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }

    const isMatch = await admin.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    admin.password = newPassword;
    await admin.save();

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
