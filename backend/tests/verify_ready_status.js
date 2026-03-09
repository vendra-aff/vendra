const axios = require('axios');

const API_URL = 'http://localhost:5000/api';
const rand = Math.floor(Math.random() * 100000);
const email = `testReady${rand}@example.com`;
const password = 'password123';

async function run() {
    try {
        // 1. Register User
        console.log(`Registering user ${email}...`);
        await axios.post(`${API_URL}/auth/signup`, { name: 'Test User', email, password });

        // 2. Login
        console.log('Logging in...');
        const loginRes = await axios.post(`${API_URL}/auth/login`, { email, password });
        const token = loginRes.data.token;
        const config = { headers: { Authorization: `Bearer ${token}` } };
        console.log('Logged in.');

        // 3. Get User ID
        console.log('Getting profile...');
        const profileRes = await axios.get(`${API_URL}/profile`, config);
        const userId = profileRes.data.id;
        console.log(`User ID: ${userId}`);

        // 4. Activate Subscription
        console.log('Initiating subscription...');
        await axios.post(`${API_URL}/subscribe/initiate`, {}, config);

        console.log('Activating subscription...');
        await axios.post(`${API_URL}/subscribe/activate`, { userId }, config);
        console.log('Subscription activated.');

        // 5. Create Store
        console.log('Creating store...');
        const storeSlug = `store-${rand}`;
        await axios.post(`${API_URL}/store/create`, {
            name: `Store ${rand}`,
            slug: storeSlug,
            description: 'Test Store'
        }, config);
        console.log(`Store created: ${storeSlug}`);

        // 6. Create Product
        console.log('Creating product...');
        const prodRes = await axios.post(`${API_URL}/products`, {
            name: 'Test Product',
            price: 100,
            stock: 100
        }, config);
        const productId = prodRes.data.productId;
        console.log(`Product created: ${productId}`);

        // 7. Create Order
        console.log('Creating order...');
        const orderRes = await axios.post(`${API_URL}/orders`, {
            store_slug: storeSlug,
            customer_name: 'John Doe',
            customer_email: 'john@example.com',
            location: '123 St',
            phone: '555-1234',
            payment_method: 'cash_on_delivery',
            items: [{
                product_id: productId,
                quantity: 1,
                price: 100
            }],
            total_price: 100,
            notes: 'Test order from script'
        }); // No auth needed for creating order usually, but checking controller...
        // controller uses req.body.items etc. no user check.
        // Wait, orderController.createOrder does NOT use req.user.
        // So config is NOT passed here.

        const orderId = orderRes.data.orderId;
        console.log(`Order created: ${orderId}`);

        // 8. Update Status to Ready
        console.log('Updating status to ready...');
        const updateRes = await axios.put(`${API_URL}/orders/${orderId}/status`, {
            status: 'ready'
        }, config);

        if (updateRes.status === 200) {
            console.log('✅ Status updated to ready successfully!');
        } else {
            console.error('❌ Status update failed with status:', updateRes.status);
            process.exit(1);
        }

        // 9. Verify Status
        console.log('Verifying order status...');
        const getOrderRes = await axios.get(`${API_URL}/orders/${orderId}`, config);
        if (getOrderRes.data.order.status === 'ready') {
            console.log('✅ Order status verified as ready!');
        } else {
            console.error(`❌ Order status is ${getOrderRes.data.order.status}, expected ready.`);
            process.exit(1);
        }

    } catch (err) {
        console.error('Test Failed!');
        console.error('Error message:', err.message);
        if (err.response) {
            console.error('Status:', err.response.status);
            try {
                console.error('Data:', JSON.stringify(err.response.data, null, 2));
            } catch (e) {
                console.error('Data (raw):', err.response.data);
            }
        } else {
            console.error('No response received (network error?)');
        }
        process.exit(1);
    }
}

run();
