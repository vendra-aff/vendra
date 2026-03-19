const pool = require('../config/db');

const check = async () => {
  try {
    const { rows } = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'affiliates'
      ORDER BY ordinal_position;
    `);
    if (rows.length === 0) {
      console.log('❌ Table "affiliates" does NOT exist.');
    } else {
      console.log('✅ Table "affiliates" exists with columns:');
      rows.forEach(r => console.log(`  - ${r.column_name} (${r.data_type}, nullable: ${r.is_nullable})`));
    }
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    process.exit(0);
  }
};

check();
