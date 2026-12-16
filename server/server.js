import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import cors from 'cors';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(bodyParser.json({ limit: '25mb' }));
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.avif',
  '.pdf',
  '.doc', '.docx', '.odt', '.rtf', '.txt'
]);
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

// JWT Secret - MUST be set in .env file (or Vercel environment variables)
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('❌ FATAL: JWT_SECRET is not set!');
  process.exit(1);
}

// Password hash - stored securely, never sent to frontend
// Generate this hash by running: node server/generateHash.js
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;
if (!ADMIN_PASSWORD_HASH) {
  console.error('❌ FATAL: ADMIN_PASSWORD_HASH is not set!');
  console.error('Run: node server/generateHash.js to create a password hash');
  process.exit(1);
}

// Save a file to GitHub (used on Vercel, where the disk is read-only)
async function saveToGitHub(filePath, text) {
  const repo = process.env.GITHUB_REPO?.trim();
  const token = process.env.GITHUB_TOKEN?.trim();
  const branch = process.env.GITHUB_BRANCH?.trim() || 'main';

  if (!repo || !token) {
    throw new Error('GITHUB_REPO or GITHUB_TOKEN is not set');
  }

  const url = `https://api.github.com/repos/${repo}/contents/${filePath}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'portfolio-editor'
  };

  // GitHub needs the current file's sha before it can be updated
  const current = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, { headers });
  if (!current.ok) {
    throw new Error(`GitHub read failed (${current.status}): ${(await current.json()).message}`);
  }
  const { sha } = await current.json();

  const result = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: `Update ${filePath}`,
      content: Buffer.from(text).toString('base64'),
      sha,
      branch
    })
  });
  if (!result.ok) {
    throw new Error(`GitHub save failed (${result.status}): ${(await result.json()).message}`);
  }
}

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    res.status(403).json({ error: 'Invalid or expired token.' });
  }
};

// Login endpoint - Only this receives passwords
app.post('/api/auth/login', async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }

    // Compare password with stored hash (happens on server only)
    const isValid = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);

    if (!isValid) {
      // Add delay to prevent brute force attacks
      await new Promise(resolve => setTimeout(resolve, 2000));
      return res.status(401).json({ error: 'Invalid password' });
    }

    // Generate JWT token (no password in token)
    const token = jwt.sign(
      { admin: true, timestamp: Date.now() },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token,
      expiresIn: 86400 // 24 hours in seconds
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Verify token endpoint
app.get('/api/auth/verify', verifyToken, (req, res) => {
  res.json({ success: true, valid: true });
});

// Get portfolio data (protected)
app.get('/api/portfolio', verifyToken, (req, res) => {
  try {
    const dataPath = path.join(__dirname, '../src/data.js');
    const content = fs.readFileSync(dataPath, 'utf8');
    res.json({ success: true, content });
  } catch (error) {
    console.error('Error reading portfolio:', error);
    res.status(500).json({ error: 'Failed to read portfolio data' });
  }
});

// Update portfolio data from JSON (protected)
app.post('/api/portfolio', verifyToken, async (req, res) => {
  try {
    const { profile, skills, projects, research, certs, experience } = req.body;

    if (!profile || !skills || !projects) {
      return res.status(400).json({ error: 'Missing required data' });
    }

    const toExport = (name, value) =>
      `export const ${name}=${JSON.stringify(value ?? [], null, 1)};`;

    const dataContent = [
      '// ============ EDIT YOUR CONTENT HERE ============',
      toExport('PROFILE', profile),
      '// skills: [name, level 1-5]',
      toExport('SKILLS', skills),
      '// add: {title,desc,tags:[],date,link,youtube,slides,docs}',
      toExport('PROJECTS', projects),
      toExport('RESEARCH', research),
      toExport('CERTS', certs),
      toExport('EXPERIENCE', experience),
      '// ================================================'
    ].join('\n') + '\n';

    // On Vercel: commit to GitHub, which triggers a new deployment
    if (process.env.VERCEL) {
      await saveToGitHub('src/data.js', dataContent);
      return res.json({
        success: true,
        message: 'Saved. The site will update after redeploying.'
      });
    }

    // Locally: back up, then write the file
    const dataPath = path.join(__dirname, '../src/data.js');
    const backupDir = path.join(__dirname, '../backups');
    fs.mkdirSync(backupDir, { recursive: true });

    if (fs.existsSync(dataPath)) {
      fs.copyFileSync(dataPath, path.join(backupDir, `data-${Date.now()}.js`));
    }

    fs.writeFileSync(dataPath, dataContent, 'utf8');
    res.json({ success: true, message: 'Portfolio updated successfully' });
  } catch (error) {
    console.error('Error updating portfolio:', error);
    res.status(500).json({ error: error.message });
  }
});

// Upload certificate file (image, PDF, or document) (protected)
// Note: works locally only. Vercel's disk is read-only.
app.post('/api/upload', verifyToken, (req, res) => {
  try {
    const { filename, data } = req.body || {};

    if (!filename || typeof filename !== 'string' || !data || typeof data !== 'string') {
      return res.status(400).json({ error: 'Filename and file data are required' });
    }

    if (process.env.VERCEL) {
      return res.status(501).json({
        error: 'Upload is not supported on the live site. Upload locally or paste a file URL.'
      });
    }

    const ext = path.extname(filename).toLowerCase();
    if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
      return res.status(400).json({
        error: 'Unsupported file type. Allowed: images (PNG, JPG, GIF, WEBP), PDF, or documents (DOC, DOCX, ODT, RTF, TXT).'
      });
    }

    const base64Content = data.includes(',') ? data.split(',')[1] : data;
    const buffer = Buffer.from(base64Content, 'base64');

    if (!buffer.length) {
      return res.status(400).json({ error: 'Uploaded file is empty' });
    }

    if (buffer.length > MAX_UPLOAD_BYTES) {
      return res.status(400).json({ error: 'File exceeds the 15 MB size limit' });
    }

    const rawBase = path.basename(filename, ext);
    const safeBase = rawBase.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').slice(0, 60) || 'certificate';
    const storedName = `${Date.now()}-${safeBase}${ext}`;
    const uploadDir = path.join(__dirname, '../public/uploads/certificates');

    fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, storedName), buffer);

    res.json({
      success: true,
      url: `/uploads/certificates/${storedName}`,
      fileName: path.basename(filename)
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

// Logout endpoint (optional - mainly handled on client side)
app.post('/api/auth/logout', verifyToken, (req, res) => {
  // In a production app, you might want to blacklist the token
  res.json({ success: true, message: 'Logged out successfully' });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server (local only; Vercel uses the exported app)
if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

export default app;
