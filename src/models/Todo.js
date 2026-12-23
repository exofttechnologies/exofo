const mongoose = require('mongoose');

const todoSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String,
      required: true,
      index: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    text: {
      type: String,
      required: [true, 'To-do text is required'],
      trim: true,
      maxlength: [200, 'To-do item cannot exceed 200 characters'],
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

todoSchema.index({ ownerId: 1, date: 1, createdAt: 1 });

todoSchema.methods.toClient = function () {
  const obj = this.toObject();
  obj.id = obj._id.toString();
  return obj;
};

module.exports = mongoose.model('Todo', todoSchema);
