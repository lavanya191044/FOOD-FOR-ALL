const pool = require('./db');
const bcrypt = require('bcrypt');

// Express route handler for POST /login
module.exports = async function (req, res) {
  console.log('Login request body:', req.body);
  const { email, password } = req.body || {};
  
  if (!email || !password) {
    return res.status(400).json({ 
      status: 'error', 
      message: 'Please provide email and password' 
    });
  }

  try {
    // First find user by email
    const [rows] = await pool.query(
      'SELECT id, username, email, phone, password, is_verified FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (!rows || rows.length === 0) {
      return res.status(401).json({ 
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    const user = rows[0];

    // Check if email is verified
    if (!user.is_verified) {
      return res.status(403).json({
        status: 'error',
        message: 'Please verify your email address before logging in. Check your inbox for the verification email.',
        verificationNeeded: true
      });
    }

    // Compare password hash
    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    // Don't send sensitive data back
    delete user.password;
    delete user.is_verified;

    // Success
    return res.json({
      status: 'success',
      message: 'Login successful',
      user
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({
      status: 'error',
      message: 'Login failed. Please try again.'
    });
  }
};
