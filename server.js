const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  email: { type: String },
  marks: [{ subject: String, marks: Number, date: { type: Date, default: Date.now } }],
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Register
app.post('/api/register', async (req, res) => {
  try {
    const { username, password, email } = req.body;
    
    if (await User.findOne({ username })) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, password: hashedPassword, email, marks: [] });
    await user.save();
    
    res.status(201).json({ success: true, message: 'Account created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign({ userId: user._id, username: user.username }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.json({ token, username: user.username, marks: user.marks });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get User Marks
app.get('/api/marks/:username', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    res.json({ marks: user.marks });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add Mark
app.post('/api/marks/add', async (req, res) => {
  try {
    const { username, subject, marks } = req.body;
    const user = await User.findOneAndUpdate(
      { username },
      { $push: { marks: { subject, marks } } },
      { new: true }
    );
    
    res.json({ success: true, marks: user.marks });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remove Mark
app.delete('/api/marks/remove/:username/:markId', async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
      { username: req.params.username },
      { $pull: { marks: { _id: req.params.markId } } },
      { new: true }
    );
    
    res.json({ success: true, marks: user.marks });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(5000, () => console.log('Server running on port 5000'));