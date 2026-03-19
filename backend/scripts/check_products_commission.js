const pool = require('../config/db');
const check = async () => {
  try {
    // Check products table for commission_rate
    const { rows } = await pool.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'products' AND column_name = 'commission_rate';
    `);
    if (rows.length === 0) {
      console.log('❌ commission_rate column does NOT exist in products. Adding it...');
      await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS commission_rate NUMERIC(5,2) DEFAULT NULL;`);
      console.log('✅ commission_rate column added to products.');
    } else {
      console.log('✅ commission_rate column already exists in products.');
    }
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    process.exit(0);
  }
};
check();
