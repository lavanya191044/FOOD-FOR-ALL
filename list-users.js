const pool = require('./db');

(async function(){
  try{
  const [rows] = await pool.query("SELECT id, username, email, is_verified, verify_token FROM users ORDER BY id DESC LIMIT 50");
    console.log(JSON.stringify(rows, null, 2));
    process.exit(0);
  }catch(err){
    console.error('Error listing users:', err);
    process.exit(1);
  }
})();
