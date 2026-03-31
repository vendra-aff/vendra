import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import useAuthGuard from '../hooks/useAuthGuard';
import useSubscriptionGuard from '../hooks/useSubscriptionGuard';
import AddAffiliateModal from '../components/AddAffiliateModal';
import EditAffiliateModal from '../components/EditAffiliateModal';
import RecordPayoutModal from '../components/RecordPayoutModal';
import AffiliateDetailsModal from '../components/AffiliateDetailsModal';
import '../styles/affiliates.css';

const Affiliates = () => {
    const { checking: authChecking } = useAuthGuard();
    const { loading: subscriptionLoading } = useSubscriptionGuard();
    const [affiliates, setAffiliates] = useState([]);
    const [stats, setStats] = useState({
        total_affiliates: 0,
        total_affiliate_orders: 0,
        total_affiliate_revenue: 0,
        total_commission_earned: 0,
        total_commission_owed: 0
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Modals
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingAffiliate, setEditingAffiliate] = useState(null);
    const [payoutAffiliate, setPayoutAffiliate] = useState(null);
    const [selectedAffiliate, setSelectedAffiliate] = useState(null);

    const token = localStorage.getItem('token');

    const fetchData = async () => {
        setLoading(true);
        try {
            const [affRes, statsRes] = await Promise.all([
                axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/affiliates?stats=true`, {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/affiliates/dashboard`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
            ]);
            setAffiliates(affRes.data.affiliates);
            setStats(statsRes.data.stats);
        } catch (err) {
            console.error('Error fetching affiliate data:', err);
            setError('Failed to fetch affiliate data.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleToggleActive = async (aff) => {
        try {
            await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/affiliates/${aff.id}`, 
                { is_active: !aff.is_active },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            fetchData();
        } catch (err) {
            alert('Failed to update affiliate status.');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this affiliate? This action cannot be undone.')) return;
        try {
            await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/affiliates/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchData();
        } catch (err) {
            alert('Failed to delete affiliate.');
        }
    };

    if (authChecking || subscriptionLoading) return <p>Loading...</p>;

    return (
        <div className="page-with-sidebar">
            <Sidebar />
            <div className="page-content">
                <div className="affiliates-container">
                    <div className="notice-banner">
                        <span className="notice-icon">ℹ️</span>
                        <p className="notice-text">
                            <strong>Note:</strong> Only the orders that are set as <strong>"delivered"</strong> are recorded on the affiliates system.
                        </p>
                    </div>

                    <div className="affiliates-header">
                        <h2>Affiliate Management</h2>
                        <button className="save-btn" onClick={() => setShowAddModal(true)}>
                            + Add Affiliate
                        </button>
                    </div>

                    <div className="stats-grid">
                        <div className="stat-card">
                            <h4>Total Affiliates</h4>
                            <p>{stats.total_affiliates}</p>
                        </div>
                        <div className="stat-card">
                            <h4>Referred Orders</h4>
                            <p>{stats.total_affiliate_orders}</p>
                        </div>
                        <div className="stat-card">
                            <h4>Total Revenue</h4>
                            <p>${Number(stats.total_affiliate_revenue).toFixed(2)}</p>
                        </div>
                        <div className="stat-card">
                            <h4>Total Commission Owed</h4>
                            <p style={{ color: '#e53e3e' }}>${Number(stats.total_commission_owed).toFixed(2)}</p>
                        </div>
                    </div>

                    {error && <p className="error-text">{error}</p>}

                    <div className="affiliates-table-container">
                        <table className="affiliates-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Phone</th>
                                    <th>Coupon</th>
                                    <th>Orders</th>
                                    <th>Revenue</th>
                                    <th>Owed</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {affiliates.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" style={{ textAlign: 'center', padding: '2rem' }}>
                                            {loading ? 'Loading...' : 'No affiliates found. Add your first affiliate to get started!'}
                                        </td>
                                    </tr>
                                ) : (
                                    affiliates.map(aff => (
                                        <tr key={aff.id}>
                                            <td><strong>{aff.name}</strong></td>
                                            <td>
                                                {aff.phone_number ? (
                                                    <a href={`tel:${aff.phone_number}`} className="phone-link" style={{ color: '#3b82f6', textDecoration: 'none' }}>
                                                        {aff.phone_number}
                                                    </a>
                                                ) : (
                                                    <span style={{ color: '#94a3b8' }}>-</span>
                                                )}
                                            </td>
                                            <td><span className="coupon-code">{aff.coupon_code}</span></td>
                                            <td>{aff.total_orders}</td>
                                            <td>${Number(aff.total_revenue).toFixed(2)}</td>
                                            <td style={{ fontWeight: 'bold', color: aff.commission_owed > 0 ? '#e53e3e' : 'inherit' }}>
                                                ${Number(aff.commission_owed).toFixed(2)}
                                            </td>
                                            <td>
                                                <button 
                                                    className={`status-badge ${aff.is_active ? 'status-active' : 'status-inactive'}`}
                                                    onClick={() => handleToggleActive(aff)}
                                                    style={{ cursor: 'pointer', border: 'none', borderRadius: '4px', padding: '4px 8px' }}
                                                    title="Click to toggle status"
                                                >
                                                    {aff.is_active ? 'Active' : 'Inactive'}
                                                </button>
                                            </td>
                                            <td>
                                                <div className="action-btns" style={{ display: 'flex', gap: '8px' }}>
                                                    <button
                                                        className="payout-btn"
                                                        onClick={() => setPayoutAffiliate(aff)}
                                                        disabled={Number(aff.commission_owed) <= 0}
                                                        style={{ 
                                                            opacity: Number(aff.commission_owed) <= 0 ? 0.5 : 1,
                                                            cursor: Number(aff.commission_owed) <= 0 ? 'not-allowed' : 'pointer'
                                                        }}
                                                    >
                                                        Payout
                                                    </button>
                                                    <button
                                                        className="details-btn"
                                                        onClick={() => setSelectedAffiliate(aff)}
                                                        style={{ background: '#3b82f6' }}
                                                    >
                                                        Details
                                                    </button>
                                                    <button 
                                                        className="edit-btn"
                                                        onClick={() => setEditingAffiliate(aff)}
                                                        style={{ background: '#f59e0b', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}
                                                        title="Edit Affiliate"
                                                    >
                                                        ✏️
                                                    </button>
                                                    <button 
                                                        className="delete-btn"
                                                        onClick={() => handleDelete(aff.id)}
                                                        style={{ background: '#ef4444', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}
                                                        title="Delete Affiliate"
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {showAddModal && (
                <AddAffiliateModal
                    onClose={() => setShowAddModal(false)}
                    onAffiliateAdded={fetchData}
                />
            )}

            {editingAffiliate && (
                <EditAffiliateModal
                    affiliate={editingAffiliate}
                    onClose={() => setEditingAffiliate(null)}
                    onAffiliateUpdated={fetchData}
                />
            )}

            {payoutAffiliate && (
                <RecordPayoutModal
                    key={payoutAffiliate.id}
                    affiliate={payoutAffiliate}
                    onClose={() => setPayoutAffiliate(null)}
                    onPayoutRecorded={fetchData}
                />
            )}

            {selectedAffiliate && (
                <AffiliateDetailsModal
                    affiliate={selectedAffiliate}
                    onClose={() => setSelectedAffiliate(null)}
                />
            )}
        </div>
    );
};

export default Affiliates;
