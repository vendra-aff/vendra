import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../styles/BrowseProducts.css';
import CartModal from '../components/CartModal';

const BrowseProducts = () => {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [loading, setLoading] = useState(true);

  // Cart state
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState('');

  // Customer info
  const [customer, setCustomer] = useState({
    name: '',
    email: '',
    location: '',
    phone: '',
    notes: ''
  });

  const [message, setMessage] = useState('');
  const [orderLoading, setOrderLoading] = useState(false);

  // Selected options per product { [productId]: { size: string, color: string } }
  const [selectedOptions, setSelectedOptions] = useState({});

  // Fetch store + products
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/storefront/${slug}`);
        setStore(res.data.store);
        setProducts(res.data.products);
        setCategories(res.data.categories || []);

        const searchParams = new URLSearchParams(window.location.search);
        const catId = searchParams.get('category');
        if (catId) {
          setSelectedCategory(Number(catId));
        }
      } catch (err) {
        console.error('Error fetching store:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [slug]);

  const handleApplyCoupon = async () => {
    if (!couponCode) return;
    try {
      setCouponMessage('Validating...');
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/affiliates/validate`, {
        store_slug: slug,
        coupon_code: couponCode
      });
      if (res.data.valid) {
        setAppliedCoupon(res.data);
        setCouponMessage(`✅ Coupon applied! ${res.data.discount_value}% discount will be applied to your total.`);
      }
    } catch (err) {
      setCouponMessage(err.response?.data?.message || 'Invalid or inactive coupon code.');
      setAppliedCoupon(null);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponMessage('');
  };

  // Cart functions
  const addToCart = (product) => {
    const options = selectedOptions[product.id] || {};
    const needsSize = product.available_sizes?.length > 0;
    const needsColor = product.available_colors?.length > 0;

    if ((needsSize && !options.size) || (needsColor && !options.color)) {
      alert("Please select size and color before adding to cart");
      return;
    }

    setCartItems(prev => {
      const existing = prev.find(item =>
        item.id === product.id &&
        item.selected_size === (options.size || null) &&
        item.selected_color === (options.color || null)
      );
      if (existing) {
        return prev.map(item =>
          item.id === product.id &&
          item.selected_size === (options.size || null) &&
          item.selected_color === (options.color || null)
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          ...product,
          quantity: 1,
          price: product.discount_price ? Number(product.discount_price) : Number(product.price),
          selected_size: options.size || null,
          selected_color: options.color || null
        }
      ];
    });
  };

  const removeFromCart = (id, size, color) => {
    setCartItems(prev => prev.filter(item => !(item.id === id && item.selected_size === size && item.selected_color === color)));
  };

  const updateQuantity = (id, size, color, qty) => {
    if (qty < 1) return;
    setCartItems(prev =>
      prev.map(item => (item.id === id && item.selected_size === size && item.selected_color === color) ? { ...item, quantity: qty } : item)
    );
  };

  const toggleCart = () => setIsCartOpen(!isCartOpen);

  const getSubtotal = () => {
    return cartItems.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);
  };

  const getTotalPrice = () => {
    const subtotal = getSubtotal();
    if (appliedCoupon) {
      return subtotal * (1 - parseFloat(appliedCoupon.discount_value) / 100);
    }
    return subtotal;
  };

  const clearCart = () => {
    setCartItems([]);
    handleRemoveCoupon();
  };

  // Place order
  const handlePlaceOrder = async () => {
    if (!customer.name || !customer.email || !customer.location || !customer.phone) {
      return setMessage('Please fill all customer info fields');
    }
    if (cartItems.length === 0) {
      return setMessage('Cart is empty');
    }

    const items = cartItems.map(item => ({
      product_id: item.id,
      quantity: item.quantity,
      price: Number(item.price),
      selected_size: item.selected_size || null,
      selected_color: item.selected_color || null
    }));

    try {
      setOrderLoading(true);
      setMessage('');

      const payload = {
        store_slug: slug,
        customer_name: customer.name,
        customer_email: customer.email,
        location: customer.location,
        phone: customer.phone,
        payment_method: 'cash_on_delivery',
        notes: customer.notes,
        items,
        total_price: getSubtotal(), // Send SUBTOTAL as the backend applies discount
        coupon_code: appliedCoupon ? couponCode : null
      };

      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/orders`, payload);
      const orderId = res.data?.orderId;

      // Redirect to confirmation page
      navigate(`/order-confirmation`, {
        state: {
          orderId,
          items: cartItems,
          total: getTotalPrice(),
          storeName: store?.name || '',
          storeSlug: slug,
          notes: customer.notes,
          discount: appliedCoupon ? (getSubtotal() * (parseFloat(appliedCoupon.discount_value) / 100)) : 0
        }
      });

      clearCart();
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to place order');
    } finally {
      setOrderLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (!store) return <div>Store not found</div>;

  const displayedProducts = selectedCategory
    ? products.filter(p => p.category_id === selectedCategory)
    : products;

  return (
    <div className="browse-products-container">
      <div className="products-header">
        <button className="back-button" onClick={() => navigate(-1)}>← Back</button>
        <h1 className="store-name">{store.name} – Our Products</h1>
        <button className="view-cart-top-btn" onClick={toggleCart}>
          🛒 View Cart ({cartItems.length})
        </button>
      </div>

      {categories.length > 0 && (
        <div className="categories-filter" style={{ display: 'flex', gap: '10px', overflowX: 'auto', padding: '15px 20px', background: '#fff', borderBottom: '1px solid #eee' }}>
          <button
            onClick={() => setSelectedCategory(null)}
            style={{ padding: '8px 16px', borderRadius: '20px', border: selectedCategory === null ? '2px solid #000' : '1px solid #ccc', background: selectedCategory === null ? '#000' : '#fff', color: selectedCategory === null ? '#fff' : '#333', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            All Products
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              style={{ padding: '8px 16px', borderRadius: '20px', border: selectedCategory === cat.id ? '2px solid #000' : '1px solid #ccc', background: selectedCategory === cat.id ? '#000' : '#fff', color: selectedCategory === cat.id ? '#fff' : '#333', cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      <div className="product-grid">
        {displayedProducts.map((product) => {
          const selected = selectedOptions[product.id] || {};

          return (
            <div key={product.id} className="product-card">
              <img src={product.image_url} alt={product.name} className="product-image" />
              <div className="product-info">
                <h3>{product.name}</h3>
                <p>{product.description}</p>
                {product.discount_price ? (
                  <>
                    <div className="discount-badge">
                      Save {Math.round((1 - parseFloat(product.discount_price) / parseFloat(product.price)) * 100)}%
                    </div>
                    <p className="price">
                      <span className="original-price-browse">${Number(product.price).toFixed(2)}</span>
                      <span className="discounted-price-browse">${Number(product.discount_price).toFixed(2)}</span>
                    </p>
                  </>
                ) : (
                  <p className="price">${Number(product.price).toFixed(2)}</p>
                )}
                {product.stock_alert && <p className="stock-alert">{product.stock_alert}</p>}

                {/* Sizes */}
                {product.available_sizes?.length > 0 && (
                  <div className="options">
                    <p>Select Size:</p>
                    <div className="size-options">
                      {product.available_sizes.map((size, idx) => (
                        <button
                          key={idx}
                          className={`size-btn ${selected.size === size ? "selected" : ""}`}
                          onClick={() =>
                            setSelectedOptions((prev) => ({
                              ...prev,
                              [product.id]: { ...selected, size },
                            }))
                          }
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Colors */}
                {product.available_colors?.length > 0 && (
                  <div className="options">
                    <p>Select Color:</p>
                    <div className="color-options">
                      {product.available_colors.map((color, idx) => (
                        <span
                          key={idx}
                          className={`color-circle ${selected.color === color ? "selected" : ""}`}
                          style={{ background: color }}
                          onClick={() =>
                            setSelectedOptions((prev) => ({
                              ...prev,
                              [product.id]: { ...selected, color },
                            }))
                          }
                          title={color}
                        ></span>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  className="add-to-cart-btn"
                  onClick={() => addToCart(product)}
                >
                  Add to Cart
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <button className="view-cart-btn" onClick={toggleCart}>
        🛒 View Cart ({cartItems.length})
      </button>

      <CartModal
        isOpen={isCartOpen}
        onClose={toggleCart}
        cartItems={cartItems}
        onRemoveItem={removeFromCart}
        onUpdateQuantity={(id, size, color, qty) => updateQuantity(id, size, color, qty)}
        totalPrice={getSubtotal()}
        customer={{
          ...customer,
          coupon_code: couponCode,
          appliedCoupon: appliedCoupon,
          couponMessage: couponMessage,
          handleApplyCoupon,
          handleRemoveCoupon,
          setCouponCode
        }}
        setCustomer={setCustomer}
        onPlaceOrder={handlePlaceOrder}
        orderLoading={orderLoading}
        message={message}
      />
    </div>
  );
};

export default BrowseProducts;
