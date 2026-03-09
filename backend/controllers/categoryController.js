const {
    createCategory,
    getCategoriesByStoreId,
    deleteCategory,
    getCategoryById,
    updateCategory
} = require('../models/categoryModel');
const { findStoreByUserId } = require('../models/storeModel');

// Create Category
exports.createCategory = async (req, res) => {
    const { name } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Name is required' });
    }

    try {
        const storeRes = await findStoreByUserId(req.user.id);
        if (storeRes.rows.length === 0) return res.status(400).json({ error: 'Store not found' });

        const store = storeRes.rows[0];
        const result = await createCategory(store.id, name);

        res.status(201).json({ message: 'Category created successfully', category: result.rows[0] });
    } catch (err) {
        console.error('Create category error:', err);
        res.status(500).json({ error: 'Failed to create category' });
    }
};

// Get Categories
exports.getCategories = async (req, res) => {
    try {
        const storeRes = await findStoreByUserId(req.user.id);
        if (storeRes.rows.length === 0) return res.status(400).json({ error: 'Store not found' });

        const store = storeRes.rows[0];
        const categories = await getCategoriesByStoreId(store.id);

        res.json(categories);
    } catch (err) {
        console.error('Get categories error:', err);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
};

// Delete Category
exports.deleteCategory = async (req, res) => {
    const categoryId = req.params.id;

    try {
        const category = await getCategoryById(categoryId);

        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        // Verify ownership (optional but recommended)
        const storeRes = await findStoreByUserId(req.user.id);
        if (storeRes.rows.length === 0 || storeRes.rows[0].id !== category.store_id) {
            return res.status(403).json({ error: 'Unauthorized to delete this category' });
        }

        await deleteCategory(categoryId);
        res.json({ message: 'Category deleted successfully' });
    } catch (err) {
        console.error('Delete category error:', err);
        res.status(500).json({ error: 'Failed to delete category' });
    }
};

// Update Category
exports.updateCategory = async (req, res) => {
    const categoryId = req.params.id;
    const { name } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Name is required' });
    }

    try {
        const category = await getCategoryById(categoryId);

        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        // Verify ownership
        const storeRes = await findStoreByUserId(req.user.id);
        if (storeRes.rows.length === 0 || storeRes.rows[0].id !== category.store_id) {
            return res.status(403).json({ error: 'Unauthorized to update this category' });
        }

        const result = await updateCategory(categoryId, name);
        res.json({ message: 'Category updated successfully', category: result.rows[0] });

    } catch (err) {
        console.error('Update category error:', err);
        res.status(500).json({ error: 'Failed to update category' });
    }
};
