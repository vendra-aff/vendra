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

  const query = ` 
    UPDATE products 
    SET name           = COALESCE($1,  name),
        price          = COALESCE($2,  price),
        description    = COALESCE($3,  description),
        stock          = COALESCE($4,  stock),
        image_url      = COALESCE($5,  image_url),
        available_sizes  = COALESCE($6::jsonb,  available_sizes),
        available_colors = COALESCE($7::jsonb,  available_colors),
        discount_price   = COALESCE($8,  discount_price),
        category_id      = COALESCE($9,  category_id),
        commission_rate  = COALESCE($10, commission_rate),
        commission_type  = COALESCE($11, commission_type),
        updated_at       = NOW()
    WHERE id = $12 AND deleted = FALSE 
    RETURNING *; 
  `;

  const values = [
    name          !== undefined ? name          : null,
    price         !== undefined ? price         : null,
    description   !== undefined ? description   : null,
    stock         !== undefined ? stock         : null,
    image_url     !== undefined ? image_url     : null,
    available_sizes  !== undefined ? JSON.stringify(available_sizes)  : null,
    available_colors !== undefined ? JSON.stringify(available_colors) : null,
    discount_price   !== undefined ? discount_price   : null,
    category_id      !== undefined ? category_id      : null,
    commission_rate  !== undefined ? commission_rate  : null,
    commission_type  !== undefined ? commission_type  : null,
    productId
  ];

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
