import React, { useState } from 'react';
import axios from 'axios';
import '../styles/modal.css';

const AddAffiliateModal = ({ onClose, onAffiliateAdded }) => {
    const [form, setForm] = useState({
        name: '',
        discount_value: '',
        phone_number: ''
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const token = localStorage.getItem('token');

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/affiliates`, form, {
                headers: { Authorization: `Bearer ${token}` }
            });
            onAffiliateAdded();
            onClose();
        } catch (err) {
            console.error('Add affiliate error:', err);
            setError(err.response?.data?.error || 'Failed to add affiliate.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal">
                <h3>Add New Affiliate</h3>
                <form onSubmit={handleSubmit} className="modal-form">
                    <label>Affiliate Name</label>
                    <input
                        type="text"
                        name="name"
                        placeholder="e.g. John Doe, Instagram Promo"
                        value={form.name}
                        onChange={handleChange}
                        required
                    />

                    <label>Phone Number</label>
                    <input
                        type="tel"
                        name="phone_number"
                        placeholder="e.g. +1234567890"
                        value={form.phone_number}
                        onChange={handleChange}
                        required
                    />

                    <label>Discount Percentage (%)</label>
                    <small style={{ display: 'block', marginBottom: '5px', color: '#64748b' }}>
                        This is the discount customers will get using the affiliate's coupon.
                    </small>
                    <input
                        type="number"
                        name="discount_value"
                        placeholder="e.g. 10"
                        value={form.discount_value}
                        onChange={handleChange}
                        min="0"
                        max="100"
                        step="0.01"
                        required
                    />

                    {error && <p className="error-text">{error}</p>}

                    <div className="modal-actions">
                        <button type="submit" className="save-btn" disabled={submitting}>
                            {submitting ? 'Creating...' : 'Create Affiliate'}
                        </button>
                        <button type="button" className="cancel-btn" onClick={onClose}>Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddAffiliateModal;
