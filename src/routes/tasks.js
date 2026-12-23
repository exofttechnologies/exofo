const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Employee = require('../models/Employee');
const { protect, adminOnly } = require('../middleware/auth');

// Helper: escape user string for safe RegExp usage
function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/tasks - fetch all tasks or filtered by employee / project / search
router.get('/', async (req, res) => {
  try {
    const { assignedEmployeeId, status, priority, search, projectId, projectCode } = req.query;
    const andConditions = [];

    if (assignedEmployeeId && String(assignedEmployeeId).trim()) {
      const target = String(assignedEmployeeId).trim();
      const targetRegex = new RegExp(`^${escapeRegex(target)}$`, 'i');
      // Also look up the employee document so matching works by _id, employeeId, email, or name
      const empOr = [
        { employeeId: target.toUpperCase() },
        { email: target.toLowerCase() },
        { name: targetRegex },
      ];
      if (/^[0-9a-fA-F]{24}$/.test(target)) {
        empOr.push({ _id: target });
      }
      const empDoc = await Employee.findOne({ $or: empOr }).select('_id employeeId email name');
      const matchValues = new Set([target]);
      if (empDoc) {
        matchValues.add(empDoc._id.toString());
        if (empDoc.employeeId) matchValues.add(empDoc.employeeId);
        if (empDoc.email) matchValues.add(empDoc.email);
      }
      const matchArr = Array.from(matchValues);
      const namePattern = empDoc?.name ? new RegExp(`^${escapeRegex(empDoc.name)}$`, 'i') : targetRegex;

      andConditions.push({
        $or: [
          { assignedEmployeeId: { $in: matchArr } },
          { assignedEmployeeEmail: { $in: matchArr.map((v) => v.toLowerCase()) } },
          { assignedEmployeeName: namePattern },
          { 'assignedEmployees.id': { $in: matchArr } },
          { 'assignedEmployees.employeeId': { $in: matchArr.map((v) => v.toUpperCase()) } },
          { 'assignedEmployees.email': { $in: matchArr.map((v) => v.toLowerCase()) } },
          { 'assignedEmployees.name': namePattern },
        ],
      });
    }

    if (projectId && String(projectId).trim()) {
      const p = String(projectId).trim();
      andConditions.push({
        $or: [{ projectId: p }, { projectCode: p }],
      });
    }
    if (projectCode && String(projectCode).trim()) {
      andConditions.push({ projectCode: String(projectCode).trim() });
    }
    if (status && status !== 'All') {
      andConditions.push({ status });
    }
    if (priority && priority !== 'All') {
      andConditions.push({ priority });
    }
    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      andConditions.push({
        $or: [
          { taskName: rx },
          { taskId: rx },
          { description: rx },
          { projectName: rx },
          { assignedEmployeeName: rx },
          { 'assignedEmployees.name': rx },
        ],
      });
    }

    const query = andConditions.length > 0 ? { $and: andConditions } : {};
    const tasks = await Task.find(query).sort({ updatedAt: -1 });
    res.json({ success: true, data: tasks.map(t => t.toClient()) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/tasks/:id - get task by id or taskId
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let task = null;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      task = await Task.findById(id);
    }
    if (!task) {
      task = await Task.findOne({ taskId: id });
    }
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    res.json({ success: true, data: task.toClient() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/tasks - create new task (admin only)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    let taskId = req.body.taskId;
    if (!taskId) {
      // Compute highest existing TSK numeric suffix to avoid collisions after deletions
      const existing = await Task.find({}, { taskId: 1 }).lean();
      const maxNum = existing.reduce((max, t) => {
        const match = String(t.taskId || '').match(/(\d+)$/);
        const num = match ? parseInt(match[1], 10) : 0;
        return Math.max(max, num);
      }, 0);
      taskId = `TSK${String(maxNum + 1).padStart(3, '0')}`;
    }

    const payload = { ...req.body, taskId };
    // Ensure single legacy fields mirror first item in assignedEmployees array when present
    if (Array.isArray(payload.assignedEmployees) && payload.assignedEmployees.length > 0) {
      const first = payload.assignedEmployees[0];
      payload.assignedEmployeeId = payload.assignedEmployeeId || first.id || first.employeeId || '';
      payload.assignedEmployeeName = payload.assignedEmployeeName || first.name || '';
      payload.assignedEmployeeAvatar = payload.assignedEmployeeAvatar || first.initials || '';
      payload.assignedEmployeeDesignation = payload.assignedEmployeeDesignation || first.designation || '';
      payload.assignedEmployeeEmail = payload.assignedEmployeeEmail || first.email || '';
      payload.assignedEmployeePhone = payload.assignedEmployeePhone || first.phone || '';
    }

    const task = await Task.create(payload);
    res.status(201).json({ success: true, data: task.toClient() });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/tasks/:id - update task
router.put('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const payload = { ...req.body };

    // Keep legacy single-assignee fields synced with assignedEmployees when provided
    if (Array.isArray(payload.assignedEmployees)) {
      if (payload.assignedEmployees.length > 0) {
        const first = payload.assignedEmployees[0];
        payload.assignedEmployeeId = first.id || first.employeeId || '';
        payload.assignedEmployeeName = first.name || '';
        payload.assignedEmployeeAvatar = first.initials || '';
        payload.assignedEmployeeDesignation = first.designation || '';
        payload.assignedEmployeeEmail = first.email || '';
        payload.assignedEmployeePhone = first.phone || '';
      } else {
        payload.assignedEmployeeId = '';
        payload.assignedEmployeeName = '';
        payload.assignedEmployeeAvatar = '';
        payload.assignedEmployeeDesignation = '';
        payload.assignedEmployeeEmail = '';
        payload.assignedEmployeePhone = '';
      }
    }

    let task = null;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      task = await Task.findByIdAndUpdate(id, payload, { new: true, runValidators: true });
    }
    if (!task) {
      task = await Task.findOneAndUpdate({ taskId: id }, payload, { new: true, runValidators: true });
    }
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    res.json({ success: true, data: task.toClient() });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/tasks/:id - delete task (admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    let task = null;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      task = await Task.findByIdAndDelete(id);
    }
    if (!task) {
      task = await Task.findOneAndDelete({ taskId: id });
    }
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
