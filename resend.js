const pool = require('./db');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });

module.exports = async function resendHandler(req, res) {
  try {
    const email = (req.body && req.body.email) || (req.query && req.query.email);
    if (!email) return res.status(400).json({ status: 'error', message: 'Email is required' });

    const [rows] = await pool.query('SELECT id, username, email, is_verified, verify_token FROM users WHERE email = ? LIMIT 1', [email]);
    if (!rows || rows.length === 0) return res.status(404).json({ status: 'error', message: 'User not found' });
    const user = rows[0];
    if (user.is_verified) return res.json({ status: 'ok', message: 'Account already verified' });

    let token = user.verify_token;
    if (!token) {
      token = uuidv4();
      await pool.query('UPDATE users SET verify_token = ? WHERE id = ?', [token, user.id]);
    }

    const verifyUrl = `${process.env.APP_URL || 'http://localhost:5000'}/verify?token=${token}`;

    // If SMTP not configured, return verifyUrl so client can show it
    if (!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)) {
      return res.json({ status: 'ok', emailSent: false, verifyUrl, message: 'SMTP not configured' });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: 'Verify your Food For All account',
      text: `Hi ${user.username || ''},\n\nPlease verify your account by clicking: Yes, it was me\n${verifyUrl}\n\nIf you didn't sign up, please ignore this email.`,
      html: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;"><h2>Welcome to Food For All!</h2><p>Hi ${user.username || ''},</p><p>Please verify your email address by clicking the button below:</p><p style="text-align:center;"><a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background:#4CAF50;color:#fff;text-decoration:none;border-radius:4px;font-weight:bold;">Yes, it was me</a></p></div>`
    };

    try {
      const info = await transporter.sendMail(mailOptions);
      return res.json({ status: 'ok', emailSent: true, messageId: info.messageId });
    } catch (err) {
      console.error('Resend email error:', err);
      return res.status(500).json({ status: 'error', emailSent: false, verifyUrl, message: err && err.message });
    }
  } catch (err) {
    console.error('Resend handler error:', err);
    return res.status(500).json({ status: 'error', message: 'Server error' });
  }
};
