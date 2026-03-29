// src/components/AddCategoryModal.jsx
import React, { useState } from 'react';
import axios from 'axios';
import '../styles/modal.css';

const AddCategoryModal = ({ onClose, onCategoryAdded }) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem('token');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name is required.');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/categories`, { name }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 201) {
        onCategoryAdded();
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add category.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3>Add New Category</h3>
        <form onSubmit={handleSubmit} className="modal-form">
          <label>Category Name</label>
          <input
            type="text"
            placeholder="E.g., T-Shirts"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            required
          />
          {error && <p className="error-text">{error}</p>}
          <div className="modal-actions">
            <button type="submit" className="save-btn" disabled={loading}>
              {loading ? 'Adding...' : 'Add Category'}
            </button>
            <button type="button" onClick={onClose} className="cancel-btn" disabled={loading}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddCategoryModal;
