const db = require('../config/db');

async function migrate() {
  try {
    console.log('Adding commission_type to products table...');
    await db.query(`
      ALTER TABLE products
      ADD COLUMN IF NOT EXISTS commission_type VARCHAR(20) DEFAULT 'percentage';
    `);
    console.log('Migration successful.');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    process.exit(0);
  }
}

migrate();
