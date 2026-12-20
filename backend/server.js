const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const dns = require('dns');
const noteRoutes = require('./routes/noteRoutes');

dotenv.config();

// Fix querySrv ECONNREFUSED on networks/ISPs blocking MongoDB SRV DNS lookups
dns.setServers(['8.8.8.8', '1.1.1.1']);

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Notes API is running',
  });
});

app.use('/api/notes', noteRoutes);

// Handle malformed JSON and unexpected errors cleanly
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON payload' });
  }
  console.error('Unhandled error:', err.message);
  return res.status(500).json({ message: 'Internal server error' });
});

const startServer = async () => {
  if (!MONGO_URI) {
    console.error('Missing MONGO_URI in environment variables. Please set it in backend/.env.');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error.message);
    process.exit(1);
  }
};

startServer();