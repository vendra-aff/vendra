const pool = require('../config/db');

const addNotesColumn = async () => {
    const client = await pool.connect();
    try {
        console.log('Adding notes column to orders table...');
        await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes TEXT');
        console.log('Successfully added notes column to orders table');
    } catch (err) {
        console.error('Error adding notes column:', err);
    } finally {
        client.release();
        pool.end();
    }
};

addNotesColumn();
