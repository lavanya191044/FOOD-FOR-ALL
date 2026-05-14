const pool = require('./db');

(async function cleanup() {
  try {
    console.log('Starting cleanup: TRUNCATE TABLE users');
    await pool.query('SET FOREIGN_KEY_CHECKS = 0');
    await pool.query('TRUNCATE TABLE users');
    await pool.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('✅ users table truncated successfully');
    process.exit(0);
  } catch (err) {
    console.error('❌ cleanup error:', err);
    process.exit(1);
  }
})();
