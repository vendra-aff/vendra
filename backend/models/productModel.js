// backend/models/productModel.js 
const db = require('../config/db');

// Create Product 
const createProduct = async (storeId, product) => {
  const { name, price, description, stock, image_url, available_sizes, available_colors, discount_price, category_id, commission_rate, commission_type } = product;

  const query = ` 
    INSERT INTO products (store_id, name, price, description, stock, image_url, available_sizes, available_colors, discount_price, category_id, commission_rate, commission_type) 
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
    RETURNING id; 
  `;

  const values = [
    storeId,
    name,
    price,
    description,
    stock,
    image_url,
    available_sizes ? JSON.stringify(available_sizes) : JSON.stringify([]),
    available_colors ? JSON.stringify(available_colors) : JSON.stringify([]),
    discount_price || null,
    category_id || null,
    commission_rate !== undefined ? commission_rate : null,
    commission_type || 'percentage'
  ];

  return db.query(query, values);
};

// Get products by store 
const getProductsByStoreId = async (storeId, categoryId = null) => {
  let query = `SELECT * FROM products WHERE store_id = $1 AND deleted = FALSE`;
  const values = [storeId];

  if (categoryId) {
    query += ` AND category_id = $2`;
    values.push(categoryId);
  }

  query += ` ORDER BY id ASC`;

  const result = await db.query(query, values);

  return result.rows.map(product => ({
    ...product,
    available_sizes: product.available_sizes || [],
    available_colors: product.available_colors || []
  }));
};

// Get product by ID 
const getProductById = async (productId) => {
  const query = `SELECT * FROM products WHERE id = $1 AND deleted = FALSE`;
  const result = await db.query(query, [productId]);

  if (result.rows.length > 0) {
    const product = result.rows[0];
    return {
      ...product,
      available_sizes: product.available_sizes || [],
      available_colors: product.available_colors || []
    };
  }
  return null;
};

// Update product 
const updateProduct = async (productId, updates) => {
  const { name, price, description, stock, image_url, available_sizes, available_colors, discount_price, category_id, commission_rate, commission_type } = updates;

  const fields = [];
  const values = [];
  let idx = 1;

  if (name !== undefined) { fields.push(`name = $${idx++}`); values.push(name); }
  if (price !== undefined) { fields.push(`price = $${idx++}`); values.push(price); }
  if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description); }
  if (stock !== undefined) { fields.push(`stock = $${idx++}`); values.push(stock); }
  if (image_url !== undefined) { fields.push(`image_url = $${idx++}`); values.push(image_url); }
  if (available_sizes !== undefined) { fields.push(`available_sizes = $${idx++}::jsonb`); values.push(available_sizes ? JSON.stringify(available_sizes) : null); }
  if (available_colors !== undefined) { fields.push(`available_colors = $${idx++}::jsonb`); values.push(available_colors ? JSON.stringify(available_colors) : null); }
  if (discount_price !== undefined) { fields.push(`discount_price = $${idx++}`); values.push(discount_price); }
  
  if (category_id !== undefined) { 
    fields.push(`category_id = $${idx++}`); 
    values.push(category_id === '' ? null : category_id); 
  }
  
  if (commission_rate !== undefined) { fields.push(`commission_rate = $${idx++}`); values.push(commission_rate === '' ? null : commission_rate); }
  if (commission_type !== undefined) { fields.push(`commission_type = $${idx++}`); values.push(commission_type); }

  if (fields.length === 0) {
    const query = `SELECT * FROM products WHERE id = $1 AND deleted = FALSE`;
    return db.query(query, [productId]);
  }

  fields.push(`updated_at = NOW()`);
  
  const query = `
    UPDATE products 
    SET ${fields.join(', ')}
    WHERE id = $${idx} AND deleted = FALSE 
    RETURNING *;
  `;
  values.push(productId);

  return db.query(query, values);
};

// Soft delete product 
const deleteProduct = async (productId) => {
  const query = `UPDATE products SET deleted = TRUE WHERE id = $1 RETURNING *;`;
  return db.query(query, [productId]);
};

// Low stock products 
const getLowStockProducts = async (storeId, threshold) => {
  const query = `SELECT * FROM products WHERE store_id = $1 AND stock <= $2 AND deleted = FALSE`;
  return db.query(query, [storeId, threshold]);
};

// Count products in store 
const countProductsByStoreId = async (storeId) => {
  const query = `SELECT COUNT(*) AS count FROM products WHERE store_id = $1 AND deleted = FALSE`;
  const result = await db.query(query, [storeId]);
  return parseInt(result.rows[0].count, 10);
};

// Count products by user 
const getProductCountByUserId = async (userId) => {
  const query = ` 
    SELECT COUNT(p.id) AS product_count 
    FROM products p 
    JOIN stores s ON p.store_id = s.id 
    WHERE s.user_id = $1 AND p.deleted = FALSE 
  `;
  return db.query(query, [userId]);
};

// Update stock after order 
const updateProductStock = async (productId, quantity) => {
  const query = ` 
    UPDATE products 
    SET stock = stock - $1 
    WHERE id = $2 AND deleted = FALSE AND stock >= $1 
    RETURNING *; 
  `;
  const result = await db.query(query, [quantity, productId]);
  if (result.rowCount === 0) throw new Error('Insufficient stock or product not found');
  return result;
};

module.exports = {
  createProduct,
  getProductsByStoreId,
  getProductById,
  updateProduct,
  deleteProduct,
  getLowStockProducts,
  countProductsByStoreId,
  getProductCountByUserId,
  updateProductStock,
};
