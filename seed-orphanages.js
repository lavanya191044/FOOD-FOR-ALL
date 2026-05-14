const pool = require('./db');

async function seed() {
  try {
    const data = [
      { name: 'g.s foundation', address: 'Vizag, Andhra Pradesh', contact_email: '', contact_phone: '' },
      { name: 'Manasu Orphanage', address: 'Vizag, Andhra Pradesh', contact_email: '', contact_phone: '' },
      { name: 'Aradhana Children Home', address: 'Vizag, Andhra Pradesh', contact_email: '', contact_phone: '' }
    ];

    for (const o of data) {
      const [exists] = await pool.query('SELECT id FROM orphanages WHERE name = ? LIMIT 1', [o.name]);
      if (!exists || exists.length === 0) {
        await pool.query('INSERT INTO orphanages (name, address, contact_email, contact_phone) VALUES (?, ?, ?, ?)', [o.name, o.address, o.contact_email, o.contact_phone]);
        console.log('Inserted orphanage', o.name);
      } else {
        console.log('Orphanage exists', o.name);
      }
    }
    process.exit(0);
  } catch (err) {
    console.error('Seed error', err);
    process.exit(1);
  }
}

seed();
