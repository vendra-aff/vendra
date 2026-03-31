const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgres://vendra_db_user:8ITCd2eCDZ4MGWd7ReDsh33fugoNTi3x@dpg-d38s5hje5dus73ae8ekg-a.frankfurt-postgres.render.com:5432/vendra_db',
  ssl: { rejectUnauthorized: false }
});

async function run() {
  try {
    await client.connect();
    const result = await client.query(`
      UPDATE products 
      SET image_url = REPLACE(image_url, 'via.placeholder.com', 'placehold.co') 
      WHERE image_url LIKE '%via.placeholder.com%';
    `);
    console.log('Fixed ' + result.rowCount + ' products.');
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}

run();
