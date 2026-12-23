const express = require('express');
const router = express.Router();
const Todo = require('../models/Todo');
const { protect } = require('../middleware/auth');

// All personal daily to-do routes require authentication and are scoped to req.user.id
router.use(protect);

// GET /api/todos/dates - distinct dates that have at least one todo for this user
router.get('/dates', async (req, res) => {
  try {
    const dates = await Todo.distinct('date', { ownerId: req.user.id });
    res.json({ success: true, data: dates });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/todos?date=YYYY-MM-DD - list user's todos (optionally filtered by date)
router.get('/', async (req, res) => {
  try {
    const query = { ownerId: req.user.id };
    if (req.query.date) {
      query.date = String(req.query.date);
    }
    const todos = await Todo.find(query).sort({ createdAt: 1 });
    res.json({ success: true, data: todos.map((t) => t.toClient()) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/todos - create a personal daily todo item
router.post('/', async (req, res) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const date = typeof req.body?.date === 'string' ? req.body.date.trim() : '';

    if (!text) {
      return res.status(400).json({ success: false, message: 'To-do text is required.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ success: false, message: 'Valid date (YYYY-MM-DD) is required.' });
    }

    const todo = await Todo.create({
      ownerId: req.user.id,
      date,
      text,
      completed: Boolean(req.body?.completed),
    });

    res.status(201).json({ success: true, data: todo.toClient() });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/todos/:id - toggle completion or edit text
router.patch('/:id', async (req, res) => {
  try {
    const updates = {};
    if (typeof req.body?.completed === 'boolean') {
      updates.completed = req.body.completed;
    }
    if (typeof req.body?.text === 'string') {
      const trimmed = req.body.text.trim();
      if (!trimmed) {
        return res.status(400).json({ success: false, message: 'To-do text cannot be empty.' });
      }
      updates.text = trimmed;
    }

    const todo = await Todo.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!todo) {
      return res.status(404).json({ success: false, message: 'To-do item not found.' });
    }

    res.json({ success: true, data: todo.toClient() });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/todos/:id - delete a personal todo item
router.delete('/:id', async (req, res) => {
  try {
    const todo = await Todo.findOneAndDelete({ _id: req.params.id, ownerId: req.user.id });
    if (!todo) {
      return res.status(404).json({ success: false, message: 'To-do item not found.' });
    }
    res.json({ success: true, message: 'To-do item deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
