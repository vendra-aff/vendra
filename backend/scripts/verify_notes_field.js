const pool = require('../config/db');
const { createOrder } = require('../models/orderModel');

const verifyNotes = async () => {
    const storeId = 2; // Retrieved store ID
    const productId = 4; // Retrieved product ID

    const orderData = {
        customer_name: 'Test Notes User',
        customer_email: 'testnotes@example.com',
        location: '123 Test St',
        phone: '1234567890',
        payment_method: 'cash_on_delivery',
        items: [
            {
                product_id: productId,
                quantity: 1,
                price: 100, // Assuming price, should ideally get from DB but for insert it matters less if validation passes
                selected_size: 'M',
                selected_color: 'Red'
            }
        ],
        total_price: 100,
        notes: 'Please leave at the front door.'
    };

    try {
        console.log('Creating order with notes...');
        const result = await createOrder(storeId, orderData);
        console.log('Order created with ID:', result.insertId);

        console.log('Verifying notes field...');
        const { rows } = await pool.query('SELECT notes FROM orders WHERE id = $1', [result.insertId]);

        if (rows.length > 0 && rows[0].notes === 'Please leave at the front door.') {
            console.log('✅ SUCCESS: Notes field verified correctly.');
        } else {
            console.error('❌ FAILURE: Notes field missing or incorrect.', rows[0]);
        }

    } catch (err) {
        console.error('Error during verification:', err);
    } finally {
        pool.end();
    }
};

verifyNotes();
