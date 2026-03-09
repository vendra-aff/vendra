const pool = require('../config/db');

async function getData() {
    const client = await pool.connect();
    try {
        const stores = await client.query('SELECT id FROM stores LIMIT 1');
        const products = await client.query('SELECT id FROM products WHERE deleted = false LIMIT 1');
        console.log('Store ID:', stores.rows[0]?.id);
        console.log('Product ID:', products.rows[0]?.id);
    } catch (e) {
        console.error(e);
    } finally {
        client.release();
        pool.end();
    }
}

getData();
