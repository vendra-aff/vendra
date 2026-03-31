import React from 'react';
import '../styles/CartModal.css';

const CartModal = ({
  isOpen,
  onClose,
  cartItems,
  onRemoveItem,
  onUpdateQuantity,
  totalPrice,
  customer,
  setCustomer,
  onPlaceOrder,
  orderLoading,
  message
}) => {
  if (!isOpen) return null;

  return (
    <div className="cart-modal-overlay">
      <div className="cart-modal">
        <div className="cart-content">
          <button className="close-btn" onClick={onClose}>Close</button>
          <h2>Your Cart</h2>

          {cartItems.length === 0 ? (
            <p>Your cart is empty.</p>
          ) : (
            <>
              <ul className="cart-list">
                {cartItems.map((item, index) => {
                  const selSize = item.selected_size || item.size || null;
                  const selColor = item.selected_color || item.color || null;
                  return (
                    <li key={index} className="cart-item">
                      <img src={item.image_url} alt={item.name} />
                      <div>
                        <h4>{item.name}</h4>
                        <p>Price: ${Number(item.price).toFixed(2)}</p>

                        {/* Show size if selected */}
                        {selSize && (
                          <p><strong>Size:</strong> {selSize}</p>
                        )}

                        {/* Show color if selected */}
                        {selColor && (
                          <div className="cart-color">
                            <strong>Color:</strong>
                            <span
                              className="cart-color-circle"
                              style={{ background: selColor }}
                              title={selColor}
                            ></span>
                            <span className="cart-color-label">{selColor}</span>
                          </div>
                        )}

                        <label>
                          Qty:
                          <input
                            type="number"
                            value={item.quantity}
                            min="1"
                            onChange={(e) =>
                              onUpdateQuantity(
                                item.id,
                                selSize,
                                selColor,
                                parseInt(e.target.value) || 1 // qty
                              )
                            }
                          />
                        </label>
                        <button
                          onClick={() => onRemoveItem(item.id, selSize, selColor)}
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

            <h3>Subtotal: ${totalPrice.toFixed(2)}</h3>

            {/* Coupon Section */}
            <div className="coupon-section" style={{ marginTop: '1.5rem', padding: '1.5rem', background: '#f1f5f9', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <label style={{ display: 'block', marginBottom: '0.8rem', fontWeight: '700', fontSize: '0.9rem', color: '#334155' }}>Have a Coupon Code?</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input
                  type="text"
                  placeholder="Enter code (e.g. SAVE10)"
                  value={customer.coupon_code || ''}
                  onChange={(e) => customer.setCouponCode(e.target.value.toUpperCase())}
                  style={{ flex: 1, padding: '10px', border: '2px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem' }}
                  disabled={!!customer.appliedCoupon}
                />
                {!customer.appliedCoupon ? (
                  <button 
                    onClick={customer.handleApplyCoupon}
                    style={{ padding: '10px 20px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', transition: 'background 0.2s' }}
                    type="button"
                  >
                    Apply
                  </button>
                ) : (
                  <button 
                    onClick={customer.handleRemoveCoupon}
                    style={{ padding: '10px 20px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                    type="button"
                  >
                    Remove
                  </button>
                )}
              </div>
              {customer.couponMessage && (
                <p style={{ marginTop: '0.8rem', fontSize: '0.8rem', fontWeight: '500', color: customer.couponMessage.includes('✅') ? '#16a34a' : '#dc2626' }}>
                  {customer.couponMessage}
                </p>
              )}
            </div>

            {customer.appliedCoupon && (
              <div style={{ marginTop: '1.2rem', padding: '0 5px', display: 'flex', justifyContent: 'space-between', fontWeight: '600', color: '#16a34a', fontSize: '1.1rem' }}>
                <span>Affiliate Discount ({customer.appliedCoupon.discount_value}%):</span>
                <span>-${(totalPrice * (customer.appliedCoupon.discount_value / 100)).toFixed(2)}</span>
              </div>
            )}

            <div style={{ marginTop: '1.5rem', borderTop: '2px dashed #e2e8f0', paddingTop: '1.2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '1.2rem', fontWeight: '700', color: '#1e293b' }}>Grand Total:</span>
              <span style={{ fontSize: '1.8rem', fontWeight: '800', color: '#2563eb' }}>
                ${ (customer.appliedCoupon 
                  ? totalPrice * (1 - customer.appliedCoupon.discount_value / 100) 
                  : totalPrice).toFixed(2) }
              </span>
            </div>

            <div className="customer-form" style={{ marginTop: '2rem' }}>
                <h3>Customer Info</h3>
                <input
                  placeholder="Name"
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                />
                <input
                  placeholder="Email"
                  value={customer.email}
                  onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                />
                <input
                  placeholder="Phone"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                />
                <input
                  placeholder="Location"
                  value={customer.location}
                  onChange={(e) => setCustomer({ ...customer, location: e.target.value })}
                />
                <textarea
                  placeholder="Order Notes (Optional)"
                  value={customer.notes}
                  onChange={(e) => setCustomer({ ...customer, notes: e.target.value })}
                  rows="3"
                  style={{ width: '100%', padding: '8px', marginTop: '10px', borderRadius: '4px', border: '1px solid #ddd', fontFamily: 'inherit', resize: 'vertical' }}
                />

                <button
                  className="checkout-btn"
                  onClick={onPlaceOrder}
                  disabled={orderLoading}
                >
                  {orderLoading ? 'Placing Order...' : 'Place Order (Cash on Delivery)'}
                </button>
                {message && <p className="message">{message}</p>}
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
};

export default CartModal;
