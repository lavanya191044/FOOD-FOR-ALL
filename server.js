// server.js
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express = require('express');
const pool = require('./db');
const jwt = require('jsonwebtoken');

const app = express();

// CORS middleware - must be before other middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'http://127.0.0.1:5500');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  next();
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname))); // serve index.html etc.

// Import routes
const donationsRouter = require('./routes/donations');

// Use routes
app.use('/api/donations', donationsRouter);

// (Admin login will be defined later after jwt import)

// Regular login endpoint
const loginHandler = require('./login');
app.post('/login', (req, res) => loginHandler(req, res));

// Register endpoint (moved to separate module)
const registerHandler = require('./register');
app.post('/register', (req, res) => registerHandler(req, res));

// Resend verification endpoint
const resendHandler = require('./resend');
app.post('/resend', (req, res) => resendHandler(req, res));

// Donations & Orphanages admin API
const donationsRoutes = require('./donations');
app.use('/api', donationsRoutes);

// --- Admin login (single, uses env vars) ---
app.post('/admin/login', express.json(), (req, res) => {
  try {
    const { email, password } = req.body || {};
    console.log('Admin login attempt:', { email });

    if (!email || !password) {
      return res.status(400).json({ status: 'error', message: 'Email and password are required' });
    }

    const adminEmail = process.env.ADMIN_EMAIL || process.env.ADMIN_USER;
    const adminPass = process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS;

    if (!adminEmail || !adminPass) {
      console.error('Admin credentials missing from environment');
      return res.status(500).json({ status: 'error', message: 'Admin credentials not configured on server' });
    }

    if (email === adminEmail && password === adminPass) {
      const token = jwt.sign({ role: 'admin', email, isAdmin: true }, process.env.JWT_SECRET || 'secret', { expiresIn: '8h' });
      console.log('Admin login successful for', email);
      return res.json({ status: 'success', token, user: { email, isAdmin: true } });
    }

    console.log('Admin login failed - invalid credentials for', email);
    return res.status(401).json({ status: 'error', message: 'Invalid admin credentials' });
  } catch (err) {
    console.error('Admin login error:', err && err.message ? err.message : err);
    return res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
});

// Debug route: list users (local only)
app.get('/debug/users', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, username, email, phone FROM users LIMIT 100');
    res.json(rows);
  } catch (err) {
    console.error('Debug users error:', err);
    res.status(500).send('Error');
  }
});

// Email verification endpoint: /verify?token=...
app.get('/verify', async (req, res) => {
  const { token } = req.query;
  
  if (!token) {
    return res.status(400).send(`
      <html>
        <head><title>Verification Failed</title></head>
        <body style="font-family: Arial, sans-serif; text-align: center; padding-top: 50px;">
          <h2 style="color: #d32f2f;">Verification Failed</h2>
          <p>Missing verification token. Please use the link from your verification email.</p>
        </body>
      </html>
    `);
  }

  try {
    // Find user by verification token
    const [rows] = await pool.query(
      'SELECT id, username, email, is_verified FROM users WHERE verify_token = ? LIMIT 1',
      [token]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).send(`
        <html>
          <head><title>Invalid Token</title></head>
          <body style="font-family: Arial, sans-serif; text-align: center; padding-top: 50px;">
            <h2 style="color: #d32f2f;">Invalid Verification Link</h2>
            <p>This verification link is invalid or has expired.</p>
            <p>Please request a new verification email or contact support.</p>
          </body>
        </html>
      `);
    }

    const user = rows[0];

    // Check if already verified
    if (user.is_verified) {
      return res.send(`
        <html>
          <head><title>Already Verified</title></head>
          <body style="font-family: Arial, sans-serif; text-align: center; padding-top: 50px;">
            <h2 style="color: #1976d2;">Account Already Verified</h2>
            <p>Your account is already verified. You can now login.</p>
            <p><a href="/" style="color: #1976d2;">Click here to login</a></p>
          </body>
        </html>
      `);
    }

    // Update user as verified
    await pool.query(
      'UPDATE users SET is_verified = TRUE, verify_token = NULL WHERE id = ?',
      [user.id]
    );

    // Return success page
    return res.send(`
      <html>
        <head><title>Verification Successful</title></head>
        <body style="font-family: Arial, sans-serif; text-align: center; padding-top: 50px;">
          <h2 style="color: #2e7d32;">Email Verified Successfully!</h2>
          <p>Thank you ${user.username}, your email (${user.email}) has been verified.</p>
          <p>You can now login to your account.</p>
          <p><a href="/" style="display: inline-block; background-color: #2e7d32; color: white; 
                               padding: 10px 20px; text-decoration: none; border-radius: 4px;">
            Login to Your Account
          </a></p>
        </body>
      </html>
    `);

  } catch (err) {
    console.error('Verification error:', err);
    return res.status(500).send(`
      <html>
        <head><title>Verification Error</title></head>
        <body style="font-family: Arial, sans-serif; text-align: center; padding-top: 50px;">
          <h2 style="color: #d32f2f;">Verification Error</h2>
          <p>Sorry, we couldn't verify your email address. Please try again later.</p>
          <p>If this problem persists, please contact support.</p>
        </body>
      </html>
    `);
  }
});

const PORT = process.env.PORT || 3000;
// Ensure verification columns exist (safe, idempotent-ish). If columns already exist, ignore the error.
(async function ensureVerificationColumns() {
  try {
    await pool.query("ALTER TABLE users ADD COLUMN verified TINYINT(1) DEFAULT 0");
    console.log('✅ added column verified');
  } catch (err) {
    if (!(err && (err.code === 'ER_DUP_FIELDNAME' || (err.message && err.message.toLowerCase().includes('duplicate') )))) {
      console.warn('Could not add verified column (ignored):', err && err.message ? err.message : err);
    }
  }
  try {
    await pool.query("ALTER TABLE users ADD COLUMN verify_token VARCHAR(255) DEFAULT NULL");
    console.log('✅ added column verify_token');
  } catch (err) {
    if (!(err && (err.code === 'ER_DUP_FIELDNAME' || (err.message && err.message.toLowerCase().includes('duplicate') )))) {
      console.warn('Could not add verify_token column (ignored):', err && err.message ? err.message : err);
    }
  }
  app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
})();
