// src/components/AddProductModal.jsx
import React, { useState } from 'react';
import axios from 'axios';
import '../styles/modal.css';

const AddProductModal = ({ onClose, onProductAdded, categories = [] }) => {
  const [form, setForm] = useState({
    name: '',
    price: '',
    description: '',
    stock: '',
    image_url: '',
    available_sizes: [],
    available_colors: [],
    category_id: '',
    discount_value: '',
    commission_rate: '',
    commission_type: 'percentage',
  });
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const token = localStorage.getItem('token');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  // Size handling
  const handleSizeChange = (e) => {
    setForm({
      ...form,
      available_sizes: e.target.value
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s),
    });
  };

  // Color handling
  const handleAddColor = () => {
    setForm({
      ...form,
      available_colors: [...form.available_colors, '#000000'], // default black
    });
  };

  const handleColorChange = (index, value) => {
    const updated = [...form.available_colors];
    updated[index] = value;
    setForm({ ...form, available_colors: updated });
  };

  const handleRemoveColor = (index) => {
    setForm({
      ...form,
      available_colors: form.available_colors.filter((_, i) => i !== index),
    });
  };

  // Image upload handler
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/upload`, formDataUpload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      setForm((prev) => ({ ...prev, image_url: res.data.url }));
    } catch (err) {
      console.error(err);
      setError('Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { 
      ...form, 
      discount_value: form.discount_value === '' ? null : form.discount_value 
    };
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/products`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 201) {
        onProductAdded();
        onClose();
      }
    } catch (err) {
      if (err.response?.status === 403) {
        setError('Product limit reached (20 max).');
      } else {
        setError(err.response?.data?.error || 'Failed to add product.');
      }
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3>Create New Product</h3>
        <form onSubmit={handleSubmit} className="modal-form">
          <label>Product Name</label>
          <input
            type="text"
            name="name"
            placeholder="Product Name"
            value={form.name}
            onChange={handleChange}
            required
          />
          <label>Price</label>
          <input
            type="number"
            name="price"
            placeholder="Price"
            value={form.price}
            onChange={handleChange}
            step="0.01"
            required
          />
          <label>Discount (%)</label>
          <input
            type="number"
            name="discount_value"
            placeholder="Discount percentage (e.g. 10)"
            value={form.discount_value}
            onChange={handleChange}
            min="0"
            max="100"
            step="0.01"
          />
          <label>Description</label>
          <input
            type="text"
            name="description"
            placeholder="Description"
            value={form.description}
            onChange={handleChange}
          />

          <div style={{ display: 'flex', gap: '15px' }}>
            <div style={{ flex: 1 }}>
              <label>Commission Rate</label>
              <input
                type="number"
                name="commission_rate"
                placeholder={form.commission_type === 'fixed' ? 'Amount (e.g. 5.00)' : 'Percentage (e.g. 10)'}
                value={form.commission_rate}
                onChange={handleChange}
                step="0.01"
                min="0"
              />
            </div>
            <div style={{ width: '150px' }}>
              <label>Type</label>
              <select name="commission_type" value={form.commission_type} onChange={handleChange} style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc' }}>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed ($)</option>
              </select>
            </div>
          </div>
          <label>Stock Number</label>
          <input
            type="number"
            name="stock"
            placeholder="Stock"
            value={form.stock}
            onChange={handleChange}
            required
          />

          <label>Category (Optional)</label>
          <select
            name="category_id"
            value={form.category_id}
            onChange={handleChange}
            style={{ width: '100%', padding: '10px', marginBottom: '15px', borderRadius: '4px', border: '1px solid #ccc' }}
          >
            <option value="">No Category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          {/* Sizes */}
          <label>Available Sizes (up to 3)</label>
          <div className="sizes-inputs">
            {[0, 1, 2].map((i) => (
              <input
                key={i}
                type="text"
                placeholder={`Size ${i + 1}`}
                value={form.available_sizes[i] || ''}
                onChange={(e) => {
                  const updated = [...form.available_sizes];
                  updated[i] = e.target.value.trim();
                  // remove empty strings
                  const cleaned = updated.filter((s) => s);
                  setForm({ ...form, available_sizes: cleaned });
                }}
              />
            ))}
          </div>

          {/* Colors */}
          <label>Available Colors</label>
          <button type="button" onClick={handleAddColor} className="add-color-btn">
            + Add Color
          </button>

          <div className="color-list">
            {form.available_colors?.map((color, index) => (
              <div key={index} className="color-item">
                <div className="color-picker-wrapper" title="Click to choose a color">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => handleColorChange(index, e.target.value)}
                    className="color-input"
                  />
                  <div
                    className="color-circle"
                    style={{ background: color }}
                  ></div>
                </div>
                <span className="color-code">{color}</span>
                <button
                  type="button"
                  className="remove-color-btn"
                  onClick={() => handleRemoveColor(index)}
                >
                  ✕
                </button>
                <small className="color-hint">Click the circle to choose a color</small>

              </div>
            ))}
          </div>

          {/* Image Upload */}
          <label>Product Image</label>
          <input type="file" accept="image/*" onChange={handleFileUpload} />
          {uploading && <p>Uploading...</p>}
          {form.image_url && (
            <img src={form.image_url} alt="Preview" style={{ width: '100px', marginTop: '10px', borderRadius: '6px' }} />
          )}

          {error && <p className="error-text">{error}</p>}
          <div className="modal-actions">
            <button type="submit" className="save-btn" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Add Product'}
            </button>
            <button type="button" onClick={onClose} className="cancel-btn">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProductModal;