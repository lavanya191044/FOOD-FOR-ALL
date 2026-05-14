const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const mysql = require('mysql2/promise');

async function test() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || '';
  const port = process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306;

  console.log('Testing DB connection with:', { host, port, user, database });
  try {
    const pool = mysql.createPool({ host, user, password, database, port, connectionLimit: 1 });
    const [rows] = await pool.query('SELECT NOW() AS now');
    console.log('Connected. Server time:', rows[0]);
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('DB connection failed:', err && err.code ? `${err.code} - ${err.message}` : err);
    process.exit(1);
  }
}

test();
