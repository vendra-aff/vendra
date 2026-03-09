const db = require('../config/db');

// Create Category
const createCategory = async (storeId, name) => {
    const query = `
    INSERT INTO categories (store_id, name)
    VALUES ($1, $2)
    RETURNING *;
  `;
    return db.query(query, [storeId, name]);
};

// Get Categories by Store
const getCategoriesByStoreId = async (storeId) => {
    const query = `SELECT * FROM categories WHERE store_id = $1 ORDER BY created_at DESC`;
    const result = await db.query(query, [storeId]);
    return result.rows;
};

// Delete Category
const deleteCategory = async (categoryId) => {
    const query = `DELETE FROM categories WHERE id = $1 RETURNING *`;
    return db.query(query, [categoryId]);
};

// Get Category by ID
const getCategoryById = async (categoryId) => {
    const query = `SELECT * FROM categories WHERE id = $1`;
    const result = await db.query(query, [categoryId]);
    return result.rows[0];
};

// Update Category
const updateCategory = async (categoryId, name) => {
    const query = `UPDATE categories SET name = $2 WHERE id = $1 RETURNING *`;
    return db.query(query, [categoryId, name]);
};

module.exports = {
    createCategory,
    getCategoriesByStoreId,
    deleteCategory,
    getCategoryById,
    updateCategory,
};
