import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/modal.css';

const AffiliateDetailsModal = ({ affiliate, onClose }) => {
    const [payouts, setPayouts] = useState([]);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem('token');

    useEffect(() => {
        const fetchPayouts = async () => {
            try {
                const res = await axios.get(
                    `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/affiliates/${affiliate.id}/payouts`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setPayouts(res.data.payouts);
            } catch (err) {
                console.error('Error fetching payouts:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchPayouts();
    }, [affiliate.id, token]);

    return (
        <div className="modal-overlay">
            <div className="modal" style={{ maxWidth: '600px' }}>
                <h3>{affiliate.name} - Detailed Performance</h3>
                {affiliate.phone_number && (
                    <p style={{ marginTop: '-0.5rem', marginBottom: '1rem', color: '#64748b', fontSize: '0.9rem' }}>
                        Contact: <a href={`tel:${affiliate.phone_number}`} style={{ color: '#3b82f6', textDecoration: 'none' }}>{affiliate.phone_number}</a>
                    </p>
                )}
                
                <div className="stats-grid" style={{ marginBottom: '1.5rem', marginTop: '1rem' }}>
                    <div className="stat-card" style={{ padding: '1rem' }}>
                        <h4 style={{ fontSize: '0.75rem' }}>Orders</h4>
                        <p style={{ fontSize: '1.25rem' }}>{affiliate.total_orders}</p>
                    </div>
                    <div className="stat-card" style={{ padding: '1rem' }}>
                        <h4 style={{ fontSize: '0.75rem' }}>Total Earned</h4>
                        <p style={{ fontSize: '1.25rem' }}>${Number(affiliate.commission_earned).toFixed(2)}</p>
                    </div>
                    <div className="stat-card" style={{ padding: '1rem' }}>
                        <h4 style={{ fontSize: '0.75rem' }}>Paid</h4>
                        <p style={{ fontSize: '1.25rem', color: '#166534' }}>${Number(affiliate.commission_paid).toFixed(2)}</p>
                    </div>
                    <div className="stat-card" style={{ padding: '1rem' }}>
                        <h4 style={{ fontSize: '0.75rem' }}>Owed</h4>
                        <p style={{ fontSize: '1.25rem', color: '#e53e3e' }}>${Number(affiliate.commission_owed).toFixed(2)}</p>
                    </div>
                </div>

                <h4 style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '0.5rem' }}>Payout History</h4>
                <div className="payout-history">
                    {loading ? (
                        <p>Loading records...</p>
                    ) : payouts.length === 0 ? (
                        <p style={{ textAlign: 'center', padding: '1rem', color: '#64748b' }}>No payouts recorded yet.</p>
                    ) : (
                        payouts.map(p => (
                            <div key={p.id} className="payout-item">
                                <div>
                                    <div className="payout-date">{new Date(p.paid_at).toLocaleDateString()}</div>
                                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{p.notes || 'No notes'}</div>
                                </div>
                                <div className="payout-amount">${Number(p.amount).toFixed(2)}</div>
                            </div>
                        ))
                    )}
                </div>

                <div className="modal-actions" style={{ marginTop: '1.5rem' }}>
                    <button className="cancel-btn" onClick={onClose}>Close</button>
                </div>
            </div>
        </div>
    );
};

export default AffiliateDetailsModal;
