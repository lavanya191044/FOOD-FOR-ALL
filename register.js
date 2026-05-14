const pool = require('./db');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const nodemailer = require('nodemailer');
require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });

// Configure email transporter
let transporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

// Express route handler for POST /register
module.exports = async function (req, res) {
  console.log('Register request body:', req.body);
  const { username, email, phone, password } = req.body || {};
  if (!username || !email || !phone || !password) {
    return res.status(400).send('Please fill in all fields.');
  }

  try {
    // Check if email already exists
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing && existing.length > 0) {
      return res.status(409).json({
        status: 'error',
        message: 'Email already registered. Please login or use a different email.'
      });
    }

    // Hash password and generate verification token
    const hashedPassword = await bcrypt.hash(password, 10);
    const verifyToken = uuidv4();

    // Insert user with verification token
    const [result] = await pool.query(
      'INSERT INTO users (username, email, phone, password, is_verified, verify_token) VALUES (?, ?, ?, ?, FALSE, ?)',
      [username, email, phone || null, hashedPassword, verifyToken]
    );
    console.log('Register success:', { id: result.insertId, username, email });

    // Send verification email
    const verifyUrl = `${process.env.APP_URL || 'http://localhost:5000'}/verify?token=${verifyToken}`;
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: 'Verify your Food For All account',
      text: `Hi ${username},\n\nPlease verify your account by clicking: Yes, it was me\n${verifyUrl}\n\nIf you didn't sign up, please ignore this email.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Welcome to Food For All!</h2>
          <p>Hi ${username},</p>
          <p>Thanks for signing up. Please verify your email address by clicking the button below:</p>
          <p style="text-align: center;">
            <a href="${verifyUrl}" 
               style="display: inline-block; padding: 12px 24px; background-color: #4CAF50; 
                      color: white; text-decoration: none; border-radius: 4px; 
                      font-weight: bold;">
              Yes, it was me
            </a>
          </p>
          <p style="color: #666; font-size: 0.9em;">
            If you didn't sign up for Food For All, please ignore this email.
          </p>
        </div>
      `
    };

    let emailSent = false;
    if (transporter) {
      try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Verification email sent:', info.messageId);
        emailSent = true;
      } catch (emailErr) {
        console.error('Failed to send verification email:', emailErr);
      }
    } else {
      console.log('SMTP not configured. Verification URL:', verifyUrl);
    }

    // Return success response
    return res.status(201).json({
      status: 'success',
      message: 'Registration successful!',
      emailSent,
      user: { id: result.insertId, username, email },
      verificationNeeded: true,
      verifyUrl: !emailSent ? verifyUrl : undefined
    });

  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({
      status: 'error',
      message: 'Registration failed. Please try again.'
    });
  }
};
