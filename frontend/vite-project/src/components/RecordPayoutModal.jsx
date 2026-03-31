import React, { useState } from 'react';
import axios from 'axios';
import '../styles/modal.css';

const RecordPayoutModal = ({ affiliate, onClose, onPayoutRecorded }) => {
    const [form, setForm] = useState({
        amount: Number(affiliate.commission_owed).toFixed(2),
        notes: ''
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
        
        if (parseFloat(form.amount) > parseFloat(affiliate.commission_owed)) {
            return setError('Payout amount cannot exceed the amount owed.');
        }

        setSubmitting(true);
        try {
            await axios.post(
                `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/affiliates/${affiliate.id}/payouts`, 
                form, 
                { headers: { Authorization: `Bearer ${token}` } }
            );
            onPayoutRecorded();
            onClose();
        } catch (err) {
            console.error('Record payout error:', err);
            setError(err.response?.data?.error || 'Failed to record payout.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal">
                <h3>Record Payout for {affiliate.name}</h3>
                <p style={{ marginBottom: '20px', color: '#64748b' }}>
                    Currently Owed: <strong>${Number(affiliate.commission_owed).toFixed(2)}</strong>
                </p>
                
                <form onSubmit={handleSubmit} className="modal-form">
                    <label>Payout Amount ($)</label>
                    <input 
                        type="number" 
                        name="amount" 
                        value={form.amount} 
                        onChange={handleChange} 
                        min="0.01" 
                        max={Number(affiliate.commission_owed)}
                        step="0.01"
                        required 
                    />

                    <label>Notes (Optional)</label>
                    <textarea 
                        name="notes" 
                        placeholder="e.g. Sent via PayPal, Check #1234" 
                        value={form.notes} 
                        onChange={handleChange}
                        style={{ width: '100%', padding: '10px', height: '80px', borderRadius: '4px', border: '1px solid #ccc' }}
                    />

                    {error && <p className="error-text">{error}</p>}

                    <div className="modal-actions">
                        <button type="submit" className="save-btn" disabled={submitting}>
                            {submitting ? 'Recording...' : 'Confirm Payout'}
                        </button>
                        <button type="button" className="cancel-btn" onClick={onClose}>Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default RecordPayoutModal;
