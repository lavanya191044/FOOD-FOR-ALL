# Food For All - User Registration System

This project implements a complete user registration system with email verification using Node.js, Express, and MySQL.

## Features

- User registration with email verification
- Secure password hashing using bcrypt
- Email verification with styled HTML emails
- Verification link with "Yes, it was me" button
- Only verified users can log in
- Proper error handling and user feedback
- SQL migrations for database setup

## Setup

1. Install dependencies:
```bash
npm install express mysql2 dotenv bcrypt uuid nodemailer
```

2. Copy `.env.example` to `.env` and configure your settings:
```bash
cp .env.example .env
```

Edit `.env` with your database and SMTP credentials.

3. Create the database:
```sql
CREATE DATABASE IF NOT EXISTS food_db;
USE food_db;
```

The server will automatically create/update the users table with required columns on first run.

4. Start the server:
```bash
node server.js
```

## API Endpoints

### POST /register
Register a new user:
```json
{
  "username": "John Doe",
  "email": "john@example.com",
  "password": "secure123",
  "phone": "1234567890"
}
```

### POST /login
Login with verified credentials:
```json
{
  "email": "john@example.com",
  "password": "secure123"
}
```

### GET /verify?token=...
Verify email address using the token from verification email.

## Email Verification

When a user registers:
1. Account is created with `is_verified = false`
2. Verification token is generated using UUID
3. Email is sent with a "Yes, it was me" button
4. User clicks button to verify
5. Account is marked as verified

### SMTP Configuration

Configure these in `.env` to enable email sending:
```
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
SMTP_SECURE=false
EMAIL_FROM="Food For All <no-reply@example.com>"
```

If SMTP is not configured:
- Registration still works
- Verification URL is returned in the JSON response
- URL is also logged to console for testing

## Security Features

- Passwords are hashed using bcrypt (10 rounds)
- Email verification required before login
- SQL injection protection via parameterized queries
- No password storage in plain text
- Verification tokens using UUID v4
- Safe error messages (no information leakage)

## Development Notes

- `db.js`: Connection pool with auto-migrations
- `register.js`: User creation & email sending
- `login.js`: Authentication with verification check
- `server.js`: Routes and verification endpoint
- `migrations.sql`: Database schema

## Troubleshooting

1. Database errors:
   - Check your MySQL credentials in `.env`
   - Ensure MySQL is running
   - Use `/debug/users` route to inspect database (development only)

2. Email not sending:
   - Verify SMTP settings in `.env`
   - Check server logs for SMTP errors
   - Without SMTP, use the `verifyUrl` from registration response
