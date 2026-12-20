const express = require('express');
const mongoose = require('mongoose');
const Note = require('../models/Note');

const router = express.Router();

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET /api/notes — List all notes (pinned first, then newest)
router.get('/', async (req, res) => {
  try {
    const notes = await Note.find().sort({ isPinned: -1, createdAt: -1 });
    return res.status(200).json(notes);
  } catch (error) {
    console.error('Error fetching notes:', error.message);
    return res.status(500).json({ message: 'Failed to fetch notes' });
  }
});

// GET /api/notes/:id — Get a single note by ID
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid note ID' });
  }

  try {
    const note = await Note.findById(id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    return res.status(200).json(note);
  } catch (error) {
    console.error('Error fetching note:', error.message);
    return res.status(500).json({ message: 'Failed to fetch note' });
  }
});

// POST /api/notes — Create a new note
router.post('/', async (req, res) => {
  const { title, content, color, isPinned } = req.body || {};

  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ message: 'Title is required' });
  }

  if (typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ message: 'Content is required' });
  }

  try {
    const noteData = {
      title: title.trim(),
      content,
    };

    if (typeof color === 'string' && color.trim()) {
      noteData.color = color.trim();
    }

    if (typeof isPinned === 'boolean') {
      noteData.isPinned = isPinned;
    }

    const note = await Note.create(noteData);
    return res.status(201).json(note);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }

    console.error('Error creating note:', error.message);
    return res.status(500).json({ message: 'Failed to create note' });
  }
});

// PUT /api/notes/:id — Update an existing note
router.put('/:id', async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid note ID' });
  }

  const { title, content, color, isPinned } = req.body || {};
  const updates = {};

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ message: 'Title cannot be empty' });
    }
    updates.title = title.trim();
  }

  if (content !== undefined) {
    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ message: 'Content cannot be empty' });
    }
    updates.content = content;
  }

  if (color !== undefined) {
    if (typeof color !== 'string' || !color.trim()) {
      return res.status(400).json({ message: 'Color must be a non-empty string' });
    }
    updates.color = color.trim();
  }

  if (isPinned !== undefined) {
    if (typeof isPinned !== 'boolean') {
      return res.status(400).json({ message: 'isPinned must be a boolean' });
    }
    updates.isPinned = isPinned;
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'No valid fields provided for update' });
  }

  try {
    const updatedNote = await Note.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!updatedNote) {
      return res.status(404).json({ message: 'Note not found' });
    }

    return res.status(200).json(updatedNote);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }

    console.error('Error updating note:', error.message);
    return res.status(500).json({ message: 'Failed to update note' });
  }
});

// DELETE /api/notes/:id — Delete a note
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid note ID' });
  }

  try {
    const deletedNote = await Note.findByIdAndDelete(id);

    if (!deletedNote) {
      return res.status(404).json({ message: 'Note not found' });
    }

    return res.status(200).json({ message: 'Note deleted successfully', id });
  } catch (error) {
    console.error('Error deleting note:', error.message);
    return res.status(500).json({ message: 'Failed to delete note' });
  }
});

module.exports = router;
