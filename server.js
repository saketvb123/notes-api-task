const express = require('express');
const rateLimit = require('express-rate-limit');

const app = express();
app.use(express.json());

let notes = [];

const createNoteLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, 
  max: 5,
  message: { error: "Rate limit exceeded. Max 5 notes per minute allowed." }
});

const clean = (str) => (typeof str === 'string' ? str.trim() : "");

app.post('/notes', createNoteLimiter, (req, res) => {
  if (!req.body) return res.status(400).json({ error: "Request body missing" });

  const title = clean(req.body.title);
  const content = clean(req.body.content);

  if (!title || !content) {
    return res.status(400).json({ error: "Title and content are required and cannot be empty." });
  }

  const newNote = {
    id: Date.now().toString(),
    title,
    content,
    updated_at: new Date()
  };

  notes.push(newNote);
  res.status(201).json(newNote);
});

app.get('/notes', (req, res) => {
  const sortedNotes = [...notes].sort((a, b) => b.updated_at - a.updated_at);
  res.json(sortedNotes);
});

app.put('/notes/:id', (req, res) => {
  const { id } = req.params;
  const noteIndex = notes.findIndex(n => n.id === id);

  if (noteIndex === -1) {
    return res.status(404).json({ error: "Note not found" });
  }

  const oldNote = notes[noteIndex];
  
  const newTitle = req.body.title !== undefined ? clean(req.body.title) : oldNote.title;
  const newContent = req.body.content !== undefined ? clean(req.body.content) : oldNote.content;

  if (newTitle === oldNote.title && newContent === oldNote.content) {
    return res.status(200).json({ 
      message: "No changes detected. Note was not updated.",
      note: oldNote 
    });
  }

  notes[noteIndex] = {
    ...oldNote,
    title: newTitle || oldNote.title,
    content: newContent || oldNote.content,
    updated_at: new Date()
  };

  res.json(notes[noteIndex]);
});

app.get('/notes/search', (req, res) => {
  const query = clean(req.query.q).toLowerCase();

  if (!query) {
    return res.status(400).json({ error: "Search query 'q' cannot be empty." });
  }

  const results = notes.filter(note => 
    note.title.toLowerCase().includes(query) || 
    note.content.toLowerCase().includes(query)
  );

  res.json(results);
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Note API is running on http://localhost:${PORT}`);
});