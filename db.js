const path = require('path');
const fs = require('fs').promises;
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const mysql = require('mysql2/promise');

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'food_db',
  port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Initialize database
async function initializeDatabase() {
  try {
    // Read and execute migrations
    const migrationSQL = await fs.readFile(path.join(__dirname, 'migrations.sql'), 'utf8');
    const statements = migrationSQL
      .split(';')
      .map(statement => statement.trim())
      .filter(statement => statement.length > 0);

    for (const statement of statements) {
      await pool.query(statement);
    }

    console.log('✅ Database initialized with required tables and columns');

    // Test connection
    const [rows] = await pool.query('SELECT NOW() as now');
    console.log(`✅ MySQL pool connected -> host=${dbConfig.host} port=${dbConfig.port} database=${dbConfig.database} user=${dbConfig.user}`);
  } catch (err) {
    console.error('❌ Database initialization error:', err);
    throw err;
  }
}

// Initialize on startup
initializeDatabase().catch(console.error);

module.exports = pool;
