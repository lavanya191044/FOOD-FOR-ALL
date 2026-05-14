const pool = require('./db');
const email = process.argv[2];
(async function(){
  if(!email){
    console.error('Usage: node get-token.js user@example.com');
    process.exit(1);
  }
  try{
    const [rows] = await pool.query('SELECT id, email, is_verified, verify_token FROM users WHERE email = ? LIMIT 1',[email]);
    if(!rows || rows.length === 0){
      console.log('No user found for', email);
      process.exit(0);
    }
    const u = rows[0];
    console.log(JSON.stringify(u, null, 2));
    process.exit(0);
  }catch(err){
    console.error('Error querying:', err);
    process.exit(2);
  }
})();