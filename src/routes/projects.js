const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const { protect, adminOnly } = require('../middleware/auth');

// Helper: find project by Mongo _id, projectCode, or exact name
async function findProjectByIdentifier(id) {
  let project = null;
  if (id.match(/^[0-9a-fA-F]{24}$/)) {
    project = await Project.findById(id);
  }
  if (!project) {
    project = await Project.findOne({
      $or: [{ projectCode: id }, { name: new RegExp(`^${id}$`, 'i') }],
    });
  }
  return project;
}

// GET /api/projects - list all non-trashed projects (supports optional history/trash query params)
router.get('/', async (req, res) => {
  try {
    const { status, priority, search, isHistorical, isDeleted } = req.query;
    const query = isDeleted === 'true' ? { isDeleted: true } : { isDeleted: { $ne: true } };

    if (isHistorical === 'true') {
      query.status = { $in: ['Completed', 'Archived'] };
    } else if (isHistorical === 'false') {
      query.status = { $nin: ['Completed', 'Archived'] };
    }

    if (status && status !== 'All') {
      query.status = status;
    }
    if (priority && priority !== 'All') {
      query.priority = priority;
    }
    if (search && search.trim()) {
      query.$or = [
        { name: new RegExp(search.trim(), 'i') },
        { projectCode: new RegExp(search.trim(), 'i') },
        { description: new RegExp(search.trim(), 'i') },
      ];
    }

    const sort = isDeleted === 'true' ? { deletedAt: -1, updatedAt: -1 } : { updatedAt: -1 };
    const projects = await Project.find(query).sort(sort);
    res.json({ success: true, data: projects.map(p => p.toClient()) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/projects/trash - list all deleted (trashed) projects (admin only)
router.get('/trash', protect, adminOnly, async (req, res) => {
  try {
    const projects = await Project.find({ isDeleted: true }).sort({ deletedAt: -1, updatedAt: -1 });
    res.json({ success: true, data: projects.map(p => p.toClient()) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/projects/trash/clear - permanently delete all projects in trash (admin only)
router.delete('/trash/clear', protect, adminOnly, async (req, res) => {
  try {
    const result = await Project.deleteMany({ isDeleted: true });
    res.json({
      success: true,
      message: `Cleared ${result.deletedCount} project(s) from trash`,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/projects/:id - get single project
router.get('/:id', async (req, res) => {
  try {
    const project = await findProjectByIdentifier(req.params.id);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    res.json({ success: true, data: project.toClient() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/projects - create new project
router.post('/', async (req, res) => {
  try {
    let projectCode = req.body.projectCode;
    if (!projectCode) {
      const count = await Project.countDocuments();
      projectCode = `PRJ${String(count + 1).padStart(3, '0')}`;
    }
    const project = await Project.create({ ...req.body, projectCode });
    res.status(201).json({ success: true, data: project.toClient() });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/projects/:id - update project
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let project = null;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      project = await Project.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
    }
    if (!project) {
      project = await Project.findOneAndUpdate(
        { $or: [{ projectCode: id }, { name: new RegExp(`^${id}$`, 'i') }] },
        req.body,
        { new: true, runValidators: true }
      );
    }
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    res.json({ success: true, data: project.toClient() });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/projects/:id/restore - retrieve a project from trash (admin only)
router.post('/:id/restore', protect, adminOnly, async (req, res) => {
  try {
    const project = await findProjectByIdentifier(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    project.isDeleted = false;
    project.deletedAt = null;
    project.deletedBy = '';
    await project.save();

    res.json({
      success: true,
      message: 'Project restored successfully',
      data: project.toClient(),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/projects/:id/permanent - permanently delete a single trashed project (admin only)
router.delete('/:id/permanent', protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    let project = null;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      project = await Project.findOneAndDelete({ _id: id, isDeleted: true });
    }
    if (!project) {
      project = await Project.findOneAndDelete({
        isDeleted: true,
        $or: [{ projectCode: id }, { name: new RegExp(`^${id}$`, 'i') }],
      });
    }
    if (!project) {
      return res.status(404).json({ success: false, message: 'Trashed project not found' });
    }
    res.json({ success: true, message: 'Project permanently deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/projects/:id - soft delete project (move directly to trash, admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const project = await findProjectByIdentifier(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    project.isDeleted = true;
    project.deletedAt = new Date();
    project.deletedBy = req.user.id || '';
    await project.save();

    res.json({
      success: true,
      message: 'Project moved to trash',
      data: project.toClient(),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
