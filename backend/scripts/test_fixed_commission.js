const db = require('../config/db');
const { createProduct } = require('../models/productModel');
const { createAffiliate, getAffiliateStatsById } = require('../models/affiliateModel');

async function runTest() {
  try {
    // 1. Get an existing store
    const storeRes = await db.query('SELECT * FROM stores LIMIT 1');
    if (storeRes.rows.length === 0) throw new Error('No store found');
    const store = storeRes.rows[0];
    const storeId = store.id;
    console.log('Using store:', store.name);

    // 2. Create an affiliate
    const affiliate = await createAffiliate(storeId, {
      name: 'Test Affiliate Fixed',
      commission_rate: 10 // Affiliate-level fallback (currently not used in query but required by schema)
    });
    console.log('Created affiliate:', affiliate.name);

    // 3. Create a product with fixed commission rate ($15 per item)
    const productInsert = await createProduct(storeId, {
      name: 'Test Fixed Commission Product',
      price: 100.00,
      description: 'Testing fixed commission',
      stock: 50,
      image_url: 'http://example.com/image.png',
      commission_rate: 15.00,
      commission_type: 'fixed'
    });
    const productId = productInsert.rows[0].id;
    console.log('Created product ID:', productId, 'with $15 fixed commission');

    // 4. Create an order with 3 items of this product
    const orderRes = await db.query(`
      INSERT INTO orders (store_id, affiliate_id, customer_name, customer_email, total_price, status, payment_method, location, phone)
      VALUES ($1, $2, 'John Doe', 'john@example.com', 300.00, 'delivered', 'cash_on_delivery', '123 Test St', '5551234567')
      RETURNING id;
    `, [storeId, affiliate.id]);
    const orderId = orderRes.rows[0].id;
    
    // 5. Add order items
    await db.query(`
      INSERT INTO order_items (order_id, product_id, quantity, price)
      VALUES ($1, $2, $3, $4)
    `, [orderId, productId, 3, 100.00]);
    console.log('Created delivered order with 3 items (Total expected commission = 3 * 15 = 45)');

    // 6. Check affiliate stats
    const stats = await getAffiliateStatsById(storeId, affiliate.id);
    console.log('Stats:', JSON.stringify(stats, null, 2));

    if (stats.commission_earned === 45) {
      console.log('✅ TEST PASSED: fixed commission is calculated correctly ($45).');
    } else {
      console.error(`❌ TEST FAILED: expected $45, got $${stats.commission_earned}`);
    }

    // Cleanup
    await db.query('DELETE FROM order_items WHERE order_id = $1', [orderId]);
    await db.query('DELETE FROM orders WHERE id = $1', [orderId]);
    await db.query('DELETE FROM products WHERE id = $1', [productId]);
    await db.query('UPDATE affiliates SET deleted = TRUE WHERE id = $1', [affiliate.id]);
    
  } catch (err) {
    console.error('Test failed:', err);
  } finally {
    process.exit(0);
  }
}

runTest();
