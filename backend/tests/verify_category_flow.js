const axios = require('axios');

const API_URL = 'http://localhost:5000/api';
const rand = Math.floor(Math.random() * 10000);
const email = `testCategory${rand}@example.com`;
const password = 'password123';

async function run() {
    try {
        // 1. Register User
        console.log(`Registering user ${email}...`);
        try {
            await axios.post(`${API_URL}/auth/register`, { name: 'Test User', email, password });
        } catch (e) {
            // Ignore if already exists (unlikely with random)
            console.log('Register failed (maybe exists?), trying login...');
        }

        // 2. Login
        console.log('Logging in...');
        const loginRes = await axios.post(`${API_URL}/auth/login`, { email, password });
        const token = loginRes.data.token;
        const config = { headers: { Authorization: `Bearer ${token}` } };

        // 3. Create Store
        console.log('Creating store...');
        try {
            await axios.post(`${API_URL}/store`, {
                name: `Store ${rand}`,
                slug: `store-${rand}`,
                description: 'Test Store'
            }, config);
        } catch (e) {
            console.log('Store creation failed, checking if store exists...');
            // Maybe user already has a store
        }

        // 4. Create Category
        console.log('Creating category...');
        const catRes = await axios.post(`${API_URL}/categories`, { name: 'Test Category' }, config);
        const categoryId = catRes.data.category.id;
        console.log('Category created:', categoryId);

        // 5. Create Product with Category
        console.log('Creating product...');
        await axios.post(`${API_URL}/products`, {
            name: 'Test Product',
            price: 100,
            description: 'Desc',
            stock: 10,
            category_id: categoryId
        }, config);

        // 6. Get Products by Category
        console.log('Fetching products by category...');
        const prodRes = await axios.get(`${API_URL}/products?category_id=${categoryId}`, config);

        const found = prodRes.data.some(p => p.category_id === categoryId);
        if (found) {
            console.log('✅ Product found in category!');
        } else {
            console.error('❌ Product NOT found in category.');
            console.log('Products returned:', prodRes.data);
            process.exit(1);
        }

        console.log('Test Passed!');
    } catch (err) {
        console.error('Test Failed:', err.response ? err.response.data : err.message);
        process.exit(1);
    }
}

run();
