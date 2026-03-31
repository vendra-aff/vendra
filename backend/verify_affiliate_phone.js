const { createAffiliate, updateAffiliate, getAffiliatesByStoreId, deleteAffiliate } = require('./models/affiliateModel');
const pool = require('./config/db');

async function verify() {
  try {
    // 1. Get a store ID
    const storeRes = await pool.query('SELECT id FROM stores LIMIT 1');
    if (storeRes.rows.length === 0) {
      console.log('No stores found, please create a store first.');
      process.exit(1);
    }
    const storeId = storeRes.rows[0].id;
    console.log(`Using store ID: ${storeId}`);

    // 2. Create an affiliate with phone number
    console.log('Creating affiliate...');
    const affiliateData = {
      name: 'Test Affiliate',
      phone_number: '+1234567890',
      discount_value: 10,
      commission_rate: 5
    };
    const newAffiliate = await createAffiliate(storeId, affiliateData);
    console.log('Created affiliate:', newAffiliate);
    
    if (newAffiliate.phone_number !== '+1234567890') {
      throw new Error(`Phone number mismatch! Expected +1234567890, got ${newAffiliate.phone_number}`);
    }

    // 3. Update the phone number
    console.log('Updating affiliate phone...');
    const updatedAffiliate = await updateAffiliate(storeId, newAffiliate.id, { phone_number: '+0987654321' });
    console.log('Updated affiliate:', updatedAffiliate);

    if (updatedAffiliate.phone_number !== '+0987654321') {
      throw new Error(`Phone number mismatch after update! Expected +0987654321, got ${updatedAffiliate.phone_number}`);
    }

    // 4. Cleanup
    console.log('Cleaning up...');
    await deleteAffiliate(storeId, newAffiliate.id);
    console.log('Verification successful!');
    process.exit(0);
  } catch (err) {
    console.error('Verification failed:', err);
    process.exit(1);
  }
}

verify();
