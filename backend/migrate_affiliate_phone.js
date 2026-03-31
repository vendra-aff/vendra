const pool = require('./config/db');

async function migrate() {
  try {
    console.log('Adding phone_number column to affiliates table...');
    await pool.query(`
      ALTER TABLE affiliates 
      ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20);
    `);
    console.log('Successfully added phone_number column.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
