const pool = require('./db');

(async function ensure() {
  try {
    try {
      await pool.query("ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT FALSE");
      console.log('✅ added is_verified');
    } catch (e) {
      console.log('is_verified exists or could not be added (ignored):', e && e.code ? e.code : e.message);
    }
    try {
      await pool.query("ALTER TABLE users ADD COLUMN verify_token VARCHAR(255) DEFAULT NULL");
      console.log('✅ added verify_token');
    } catch (e) {
      console.log('verify_token exists or could not be added (ignored):', e && e.code ? e.code : e.message);
    }
    process.exit(0);
  } catch (err) {
    console.error('error ensuring columns:', err);
    process.exit(1);
  }
})();