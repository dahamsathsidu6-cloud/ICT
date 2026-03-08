import { connectToDatabase } from '@/lib/db';
import User from '@/models/User';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export default async function handler(req, res) {
  await connectToDatabase();

  if (req.method === 'POST') {
    const { action, username, password } = req.body;

    if (action === 'register') {
      const exists = await User.findOne({ username });
      if (exists) return res.status(400).json({ error: 'Username exists' });

      const hashed = await bcrypt.hash(password, 10);
      const user = new User({ username, password: hashed, marks: [] });
      await user.save();

      return res.status(201).json({ success: true });
    }

    if (action === 'login') {
      const user = await User.findOne({ username });
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

      const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
      return res.json({ token, username, marks: user.marks });
    }
  }
}