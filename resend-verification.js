require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });
const pool = require('./db');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error('Usage: node resend-verification.js user@example.com');
    process.exit(1);
  }

  try {
    const [rows] = await pool.query('SELECT id, username, email, is_verified, verify_token FROM users WHERE email = ? LIMIT 1', [email]);
    if (!rows || rows.length === 0) {
      console.error('No user found with email:', email);
      process.exit(1);
    }
    const user = rows[0];
    if (user.is_verified) {
      console.log('User already verified:', email);
      process.exit(0);
    }

    let token = user.verify_token;
    if (!token) {
      token = uuidv4();
      await pool.query('UPDATE users SET verify_token = ? WHERE id = ?', [token, user.id]);
      console.log('Generated new verify_token for user');
    }

    // Create transporter
    if (!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)) {
      console.warn('SMTP not configured in .env. Verification URL:');
      console.log(`${process.env.APP_URL || 'http://localhost:5000'}/verify?token=${token}`);
      process.exit(0);
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });

    const verifyUrl = `${process.env.APP_URL || 'http://localhost:5000'}/verify?token=${token}`;
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: 'Verify your Food For All account',
      text: `Hi ${user.username || ''},\n\nPlease verify your account by clicking: Yes, it was me\n${verifyUrl}\n\nIf you didn't sign up, please ignore this email.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Welcome to Food For All!</h2>
          <p>Hi ${user.username || ''},</p>
          <p>Please verify your email address by clicking the button below:</p>
          <p style="text-align: center;">
            <a href="${verifyUrl}" 
               style="display: inline-block; padding: 12px 24px; background-color: #4CAF50; 
                      color: white; text-decoration: none; border-radius: 4px; 
                      font-weight: bold;">
              Yes, it was me
            </a>
          </p>
        </div>
      `
    };

    try {
      const info = await transporter.sendMail(mailOptions);
      console.log('Verification email sent:', info && info.messageId);
      console.log('Accepted:', info.accepted || []);
      process.exit(0);
    } catch (err) {
      console.error('Failed to send verification email:', err);
      console.log('Verification URL (fallback):', verifyUrl);
      process.exit(2);
    }

  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

main();
