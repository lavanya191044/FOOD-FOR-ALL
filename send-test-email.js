require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });
const nodemailer = require('nodemailer');

async function run() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.error('SMTP not configured in .env');
    process.exit(1);
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT,10) : 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });

  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: 'chikkalareshma@gmail.com',
    subject: 'Test — Food For All SMTP',
    text: 'This is a test message from your Food For All app.'
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Test email sent:', info);
    process.exit(0);
  } catch (err) {
    console.error('Test email failed:', err);
    process.exit(1);
  }
}

run();