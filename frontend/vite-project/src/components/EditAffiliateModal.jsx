import React, { useState } from 'react';
import axios from 'axios';
import '../styles/modal.css';

const EditAffiliateModal = ({ affiliate, onClose, onAffiliateUpdated }) => {
    const [form, setForm] = useState({
        name: affiliate.name || '',
        discount_value: affiliate.discount_value || '',
        phone_number: affiliate.phone_number || ''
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
            await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/affiliates/${affiliate.id}`, form, {
                headers: { Authorization: `Bearer ${token}` }
            });
            onAffiliateUpdated();
            onClose();
        } catch (err) {
            console.error('Update affiliate error:', err);
            setError(err.response?.data?.error || 'Failed to update affiliate.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal">
                <h3>Edit Affiliate</h3>
                <form onSubmit={handleSubmit} className="modal-form">
                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Affiliate Name</label>
                        <input
                            type="text"
                            name="name"
                            placeholder="e.g. John Doe, Instagram Promo"
                            value={form.name}
                            onChange={handleChange}
                            required
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid #e2e8f0' }}
                        />
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Phone Number</label>
                        <input
                            type="tel"
                            name="phone_number"
                            placeholder="e.g. +1234567890"
                            value={form.phone_number}
                            onChange={handleChange}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid #e2e8f0' }}
                        />
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Discount Percentage (%)</label>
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
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid #e2e8f0' }}
                        />
                    </div>

                    {error && <p className="error-text" style={{ color: '#ef4444', marginBottom: '1rem' }}>{error}</p>}

                    <div className="modal-actions" style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                        <button type="submit" className="save-btn" disabled={submitting}>
                            {submitting ? 'Updating...' : 'Update Affiliate'}
                        </button>
                        <button type="button" className="cancel-btn" onClick={onClose}>Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditAffiliateModal;
