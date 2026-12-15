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
const PORT = process.env.PORT || 3001;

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

// JWT Secret - MUST be set in .env file
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('❌ FATAL: JWT_SECRET not set in .env file!');
  process.exit(1);
}

// Password hash - stored securely, never sent to frontend
// Generate this hash by running: node server/generateHash.js
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;
if (!ADMIN_PASSWORD_HASH) {
  console.error('❌ FATAL: ADMIN_PASSWORD_HASH not set in .env file!');
  console.error('Run: node server/generateHash.js to create a password hash');
  process.exit(1);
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

// Get data.js content (protected) - DEPRECATED
app.get('/api/data', verifyToken, (req, res) => {
  try {
    const dataPath = path.join(__dirname, '../src/data.js');
    const content = fs.readFileSync(dataPath, 'utf8');
    res.json({ success: true, content });
  } catch (error) {
    console.error('Error reading data.js:', error);
    res.status(500).json({ error: 'Failed to read data file' });
  }
});

// Update data.js content (protected) - DEPRECATED
app.post('/api/data', verifyToken, (req, res) => {
  try {
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    // Basic validation - check if it's valid JS
    if (!content.includes('export const PROFILE') || !content.includes('export const PROJECTS')) {
      return res.status(400).json({ error: 'Invalid data.js format' });
    }

    const dataPath = path.join(__dirname, '../src/data.js');
    
    // Create backup before updating
    const backupPath = path.join(__dirname, '../backups', `data-${Date.now()}.js`);
    const backupDir = path.dirname(backupPath);
    
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    // Backup current file
    if (fs.existsSync(dataPath)) {
      fs.copyFileSync(dataPath, backupPath);
    }

    // Write new content
    fs.writeFileSync(dataPath, content, 'utf8');

    res.json({ 
      success: true, 
      message: 'Data updated successfully',
      backup: backupPath 
    });
  } catch (error) {
    console.error('Error updating data.js:', error);
    res.status(500).json({ error: 'Failed to update data file' });
  }
});

// Get portfolio data as JSON (protected)
app.get('/api/portfolio', verifyToken, (req, res) => {
  try {
    const dataPath = path.join(__dirname, '../src/data.js');
    const content = fs.readFileSync(dataPath, 'utf8');
    
    // Parse the data.js file to extract values
    const profileMatch = content.match(/export const PROFILE=\{([^}]+)\}/s);
    const skillsMatch = content.match(/export const SKILLS=\{([^}]+)\}/s);
    const projectsMatch = content.match(/export const PROJECTS=\[([^\]]+)\]/s);
    const researchMatch = content.match(/export const RESEARCH=\[([^\]]+)\]/s);
    const certsMatch = content.match(/export const CERTS=\[([^\]]+)\]/s);
    const experienceMatch = content.match(/export const EXPERIENCE=\[([^\]]+)\]/s);
    
    // For now, just return the raw content - client will parse it
    res.json({ success: true, content });
  } catch (error) {
    console.error('Error reading portfolio:', error);
    res.status(500).json({ error: 'Failed to read portfolio data' });
  }
});

// Update portfolio data from JSON (protected)
app.post('/api/portfolio', verifyToken, (req, res) => {
  try {
    const { profile, skills, projects, research, certs, experience } = req.body;

    if (!profile || !skills || !projects) {
      return res.status(400).json({ error: 'Missing required data' });
    }

    // Generate data.js content
    const dataContent = `// ============ EDIT YOUR CONTENT HERE ============
export const PROFILE={
 name:"${profile.name}",
 roles:${JSON.stringify(profile.roles)},
 bio:"${profile.bio.replace(/"/g, '\\"')}",
 email:"${profile.email}",
 github:"${profile.github}",
 linkedin:"${profile.linkedin}",
 profileImage:"${profile.profileImage}"
};
// skills: [name, level 1-5]
export const SKILLS=${JSON.stringify(skills, null, 1).replace(/\n/g, '')};
// add: {title,desc,tags:[],date,link,youtube,slides,docs}
export const PROJECTS=${JSON.stringify(projects, null, 1)};
export const RESEARCH=${JSON.stringify(research, null, 1)};
export const CERTS=${JSON.stringify(certs, null, 1)};
export const EXPERIENCE=${JSON.stringify(experience, null, 1)};
// ================================================
`;

    const dataPath = path.join(__dirname, '../src/data.js');
    
    // Create backup before updating
    const backupPath = path.join(__dirname, '../backups', `data-${Date.now()}.js`);
    const backupDir = path.dirname(backupPath);
    
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    // Backup current file
    if (fs.existsSync(dataPath)) {
      fs.copyFileSync(dataPath, backupPath);
    }

    // Write new content
    fs.writeFileSync(dataPath, dataContent, 'utf8');

    res.json({ 
      success: true, 
      message: 'Portfolio updated successfully',
      backup: backupPath 
    });
  } catch (error) {
    console.error('Error updating portfolio:', error);
    res.status(500).json({ error: 'Failed to update portfolio data' });
  }
});

// Upload certificate file (image, PDF, or document) (protected)
app.post('/api/upload', verifyToken, (req, res) => {
  try {
    const { filename, data } = req.body || {};

    if (!filename || typeof filename !== 'string' || !data || typeof data !== 'string') {
      return res.status(400).json({ error: 'Filename and file data are required' });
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

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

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

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
  console.log(`🔒 JWT Secret: ${JWT_SECRET ? '✓ Set' : '✗ Missing'}`);
  console.log(`🔑 Admin Hash: ${ADMIN_PASSWORD_HASH ? '✓ Set' : '✗ Missing'}`);
});

export default app;
