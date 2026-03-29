// src/components/CategoryDetailsModal.jsx
import React, { useState } from 'react';
import axios from 'axios';
import '../styles/modal.css';

const CategoryDetailsModal = ({ category, products, onClose, onCategoryUpdated, onCategoryDeleted, onProductUpdated }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(category.name);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  
  const token = localStorage.getItem('token');

  // Update Category Name
  const handleSaveName = async () => {
    if (!editName.trim()) {
      setError('Name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/categories/${category.id}`, 
        { name: editName },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setIsEditing(false);
      onCategoryUpdated();
    } catch (err) {
      setError('Failed to update category name.');
    } finally {
      setSaving(false);
    }
  };

  // Delete Category
  const handleDeleteCategory = async () => {
    if (!window.confirm(`Are you sure you want to delete the category "${category.name}"? This action cannot be undone.`)) {
      return;
    }
    setSaving(true);
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/categories/${category.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onCategoryDeleted();
      onClose();
    } catch (err) {
      setError('Failed to delete category.');
      setSaving(false);
    }
  };

  // Remove Product from Category (unassign)
  const handleRemoveProduct = async (product) => {
    try {
      // Unassign category_id by essentially updating the product
      const updatedProduct = {
        ...product,
        // we might not have all fields from 'product' exactly matching the update endpoint required fields,
        // but the update product endpoint accepts partial updates or we can just send the basic fields.
        // Actually, updateProductValidator requires name, price, stock, which we have.
        category_id: null
      };

      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/products/${product.id}`,
        updatedProduct,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      onProductUpdated(); // refresh the parent state
    } catch (err) {
      setError('Failed to remove product from category.');
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: '600px', width: '90%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          
          {isEditing ? (
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input 
                type="text" 
                value={editName} 
                onChange={(e) => setEditName(e.target.value)} 
                style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              />
              <button className="save-btn" onClick={handleSaveName} disabled={saving}>Save</button>
              <button className="cancel-btn" onClick={() => setIsEditing(false)} disabled={saving}>Cancel</button>
            </div>
          ) : (
            <h3 style={{ margin: 0 }}>
              {category.name} 
              <button 
                onClick={() => setIsEditing(true)} 
                style={{ background: 'none', border: 'none', color: '#ff6600', cursor: 'pointer', marginLeft: '10px' }}>
                ✏️ Edit
              </button>
            </h3>
          )}

          <button className="delete-btn" onClick={handleDeleteCategory} disabled={saving}>
            🗑️ Delete Category
          </button>
        </div>

        {error && <p className="error-text">{error}</p>}

        <h4 style={{ marginBottom: '10px' }}>Products in this Category</h4>
        
        {products.length === 0 ? (
          <p>No products assigned to this category.</p>
        ) : (
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            <table className="product-table" style={{ width: '100%', fontSize: '0.9rem' }}>
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map((prod) => (
                  <tr key={prod.id}>
                    <td>
                      <img
                        src={prod.image_url || 'https://placehold.co/40x40'}
                        alt={prod.name}
                        style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                      />
                    </td>
                    <td>{prod.name}</td>
                    <td>
                      <button 
                        className="cancel-btn" 
                        style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                        onClick={() => handleRemoveProduct(prod)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="modal-actions" style={{ marginTop: '20px' }}>
          <button type="button" onClick={onClose} className="cancel-btn">Close</button>
        </div>
      </div>
    </div>
  );
};

export default CategoryDetailsModal;
